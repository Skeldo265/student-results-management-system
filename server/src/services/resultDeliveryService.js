const pool = require("../../config/database");
const { sendResultReleasedEmail } = require("./Resendservice");

const channelAddress = {
    email: (guardian) => guardian.email,
    whatsapp: (guardian) => guardian.whatsapp_phone || guardian.primary_phone,
    sms: (guardian) => guardian.primary_phone,
};

async function releaseResultNotifications({ resultSummaryId, schoolId, userId }) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const summaryResult = await client.query(
            `
                SELECT
                    srs.id,
                    srs.student_id,
                    srs.academic_year_id,
                    srs.academic_term_id,
                    srs.class_group_id,
                    srs.total_marks,
                    srs.total_possible_marks,
                    srs.average_percentage,
                    srs.overall_grade_letter,
                    srs.class_position,
                    CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
                    sa.admission_number,
                    cg.class_name,
                    sch.school_name,
                    ay.year_label AS academic_year_name,
                    at.term_name AS academic_term_name,
                    srs.result_status,
                    srs.is_locked
                FROM student_result_summaries srs
                JOIN students s ON s.id = srs.student_id
                LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
                JOIN class_groups cg ON cg.id = srs.class_group_id
                JOIN schools sch ON sch.id = srs.school_id
                JOIN academic_years ay ON ay.id = srs.academic_year_id
                JOIN academic_terms at ON at.id = srs.academic_term_id
                WHERE srs.id = $1
                  AND srs.school_id = $2
                  AND srs.deleted_at IS NULL
                FOR UPDATE OF srs
            `,
            [resultSummaryId, schoolId]
        );

        if (summaryResult.rows.length === 0) {
            const error = new Error("Result summary was not found.");
            error.statusCode = 404;
            throw error;
        }

        const summary = summaryResult.rows[0];
        if (summary.result_status !== "approved" || !summary.is_locked) {
            const error = new Error("Result must be approved before release.");
            error.statusCode = 409;
            throw error;
        }
        const publicationResult = await client.query(
            `
                UPDATE student_result_summaries
                SET is_published = TRUE,
                    result_status = 'released',
                    published_at = NOW(),
                    published_by_user_id = $2
                WHERE id = $1 AND is_published = FALSE
                RETURNING id
            `,
            [resultSummaryId, userId]
        );

        if (publicationResult.rows.length === 0) {
            const error = new Error("Result summary has already been released.");
            error.statusCode = 409;
            throw error;
        }

        const subjectsResult = await client.query(
            `
                SELECT
                    sub.subject_name,
                    srsu.exam_marks,
                    srsu.total_possible_marks,
                    srsu.percentage_score,
                    srsu.grade_letter,
                    srsu.grade_point,
                    srsu.teacher_comment
                FROM student_result_subjects srsu
                JOIN subjects sub ON sub.id = srsu.subject_id
                WHERE srsu.result_summary_id = $1
                ORDER BY sub.subject_name
            `,
            [resultSummaryId]
        );

        const guardianResult = await client.query(
            `
                SELECT
                    g.id,
                    CONCAT_WS(' ', g.first_name, g.last_name) AS guardian_name,
                    g.primary_phone,
                    g.email,
                    g.whatsapp_phone,
                    gp.preferred_channel,
                    sg.is_primary_contact
                FROM student_guardians sg
                JOIN guardians g ON g.id = sg.guardian_id
                LEFT JOIN guardian_notification_preferences gp ON gp.guardian_id = g.id
                WHERE sg.student_id = $1
                  AND sg.school_id = $2
                  AND sg.can_receive_results = TRUE
                  AND g.is_active = TRUE
                  AND g.deleted_at IS NULL
                ORDER BY sg.is_primary_contact DESC, g.created_at
            `,
            [summary.student_id, schoolId]
        );

        const messageBody = [
            summary.school_name,
            `Student: ${summary.student_name}`,
            `Class: ${summary.class_name}`,
            `Term: ${summary.academic_term_name}, ${summary.academic_year_name}`,
            ...subjectsResult.rows.map((subject) =>
                `${subject.subject_name}: ${subject.percentage_score}%${subject.grade_letter ? ` (${subject.grade_letter})` : ""}`
            ),
            `Average: ${summary.average_percentage}%${summary.overall_grade_letter ? ` (${summary.overall_grade_letter})` : ""}`,
        ].join("\n");

        const deliveries = [];
        const skippedGuardians = []; // eligible guardian, but no usable address for their channel
        for (const guardian of guardianResult.rows) {
            // A guardian with no row in guardian_notification_preferences
            // has preferred_channel = null. Default them to email rather
            // than dropping them from delivery entirely.
            const channel = guardian.preferred_channel || "email";
            const address = channelAddress[channel]?.(guardian);

            if (!address) {
                skippedGuardians.push({ guardianName: guardian.guardian_name, channel });
                continue;
            }

            const batchResult = await client.query(
                `
                    INSERT INTO notification_batches
                        (school_id, result_summary_id, channel, campaign_type, message_subject, message_body, payload, created_by_user_id)
                    VALUES ($1, $2, $3, 'result_publication', $4, $5, $6, $7)
                    RETURNING id
                `,
                [
                    schoolId,
                    resultSummaryId,
                    channel,
                    `Result for ${summary.student_name}`,
                    messageBody,
                    JSON.stringify({ studentId: summary.student_id, guardianId: guardian.id }),
                    userId,
                ]
            );

            // Insert as 'queued' (default/safe state); updated to the real
            // outcome ('sent'/'failed') after the send attempt below, for
            // channels that are actually implemented.
            const recipientResult = await client.query(
                `
                    INSERT INTO notification_recipients
                        (notification_batch_id, guardian_id, student_id, recipient_name, recipient_address, channel, delivery_status)
                    VALUES ($1, $2, $3, $4, $5, $6, 'queued')
                    RETURNING id
                `,
                [batchResult.rows[0].id, guardian.id, summary.student_id, guardian.guardian_name, address, channel]
            );

            deliveries.push({
                guardianId: guardian.id,
                channel,
                address,
                batchId: batchResult.rows[0].id,
                recipientId: recipientResult.rows[0].id,
            });
        }

        await client.query("COMMIT");

        // Sending happens after COMMIT, deliberately: the release itself
        // (is_published/result_status) must succeed even if an email
        // provider call fails or times out. Each delivery is wrapped in
        // its own try/catch so one bad email (or one failed status update)
        // can never throw past this function and get mistaken for the
        // release itself having failed.
        for (const delivery of deliveries) {
            if (delivery.channel !== "email") {
                continue; // sms/whatsapp: left as 'queued' until those senders exist
            }

            try {
                const guardian = guardianResult.rows.find((g) => g.id === delivery.guardianId);

                const classSizeResult = await pool.query(
                    `
                        SELECT COUNT(*)::INTEGER AS count
                        FROM student_result_summaries
                        WHERE class_group_id = $1
                          AND academic_year_id = $2
                          AND academic_term_id = $3
                          AND school_id = $4
                          AND deleted_at IS NULL
                    `,
                    [summary.class_group_id, summary.academic_year_id, summary.academic_term_id, schoolId]
                );

                const outcome = await sendResultReleasedEmail({
                    guardianEmail: delivery.address,
                    guardianName: guardian?.guardian_name,
                    studentName: summary.student_name,
                    admissionNumber: summary.admission_number,
                    className: summary.class_name,
                    schoolName: summary.school_name,
                    academicYear: summary.academic_year_name,
                    termLabel: summary.academic_term_name,
                    subjects: subjectsResult.rows.map((subject) => ({
                        subjectName: subject.subject_name,
                        examMarks: subject.exam_marks,
                        totalPossibleMarks: subject.total_possible_marks,
                        percentageScore: subject.percentage_score,
                        gradeLetter: subject.grade_letter,
                        gradePoint: subject.grade_point,
                        teacherComment: subject.teacher_comment,
                    })),
                    totalMarks: summary.total_marks,
                    totalPossibleMarks: summary.total_possible_marks,
                    averagePercentage: summary.average_percentage,
                    overallGrade: summary.overall_grade_letter,
                    classPosition: summary.class_position,
                    totalStudents: classSizeResult.rows[0]?.count,
                });

                delivery.success = outcome.success;
                if (!outcome.success) delivery.error = outcome.error;

                await pool.query(
                    `
                        UPDATE notification_recipients
                        SET delivery_status = $2,
                            provider_name = 'resend',
                            provider_message_id = $3,
                            failure_reason = $4,
                            sent_at = CASE WHEN $2 = 'sent' THEN NOW() ELSE sent_at END
                        WHERE id = $1
                    `,
                    [
                        delivery.recipientId,
                        outcome.success ? "sent" : "failed",
                        outcome.id || null,
                        outcome.success ? null : outcome.error,
                    ]
                );

                await pool.query(
                    `
                        UPDATE notification_batches
                        SET status = $2,
                            sent_at = CASE WHEN $2 = 'sent' THEN NOW() ELSE sent_at END
                        WHERE id = $1
                    `,
                    [delivery.batchId, outcome.success ? "sent" : "failed"]
                );

                if (!outcome.success) {
                    console.error(
                        `Result email failed for recipient ${delivery.recipientId} (${delivery.address}):`,
                        outcome.error
                    );
                }
            } catch (deliveryError) {
                // A failure here (e.g. a DB error while recording the
                // outcome) must not be mistaken for the release failing —
                // the release already committed above. Just record it.
                delivery.success = false;
                delivery.error = deliveryError.message || "Unknown delivery error";
                console.error(
                    `Unexpected error handling delivery for recipient ${delivery.recipientId}:`,
                    deliveryError
                );
            }
        }

        const emailAttempts = deliveries.filter((d) => d.channel === "email");
        const emailsSent = emailAttempts.filter((d) => d.success === true).length;
        const emailsFailed = emailAttempts.filter((d) => d.success === false).length;

        // No guardian record at all, or every guardian lacked a usable
        // address for their channel — either way, zero emails were even
        // attempted for this student, which looks identical to "all sent
        // fine" unless it's called out explicitly.
        const noGuardianContact = guardianResult.rows.length === 0 || deliveries.length === 0;

        return {
            resultSummaryId,
            studentId: summary.student_id,
            studentName: summary.student_name,
            released: true, // the DB release above already committed by this point
            emailsSent,
            emailsFailed,
            noGuardianContact,
            skippedGuardians: skippedGuardians.map((g) => g.guardianName),
            deliveries,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { releaseResultNotifications };