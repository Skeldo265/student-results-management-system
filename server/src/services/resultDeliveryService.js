const pool = require("../../config/database");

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
                    srs.academic_term_id,
                    srs.average_percentage,
                    srs.overall_grade_letter,
                    CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
                    cg.class_name,
                    sch.school_name,
                    ay.year_label AS academic_year_name,
                    at.term_name AS academic_term_name,
                    srs.result_status,
                    srs.is_locked
                FROM student_result_summaries srs
                JOIN students s ON s.id = srs.student_id
                JOIN class_groups cg ON cg.id = srs.class_group_id
                JOIN schools sch ON sch.id = srs.school_id
                JOIN academic_years ay ON ay.id = srs.academic_year_id
                JOIN academic_terms at ON at.id = srs.academic_term_id
                WHERE srs.id = $1
                  AND srs.school_id = $2
                  AND srs.deleted_at IS NULL
                FOR UPDATE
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
                SELECT sub.subject_name, srsu.percentage_score, srsu.grade_letter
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
        for (const guardian of guardianResult.rows) {
            const channel = guardian.preferred_channel;
            const address = channelAddress[channel]?.(guardian);

            if (!address) {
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

            await client.query(
                `
                    INSERT INTO notification_recipients
                        (notification_batch_id, guardian_id, student_id, recipient_name, recipient_address, channel, delivery_status)
                    VALUES ($1, $2, $3, $4, $5, $6, 'queued')
                `,
                [batchResult.rows[0].id, guardian.id, summary.student_id, guardian.guardian_name, address, channel]
            );

            deliveries.push({ guardianId: guardian.id, channel, address });
        }

        await client.query("COMMIT");
        return {
            resultSummaryId,
            studentId: summary.student_id,
            studentName: summary.student_name,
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