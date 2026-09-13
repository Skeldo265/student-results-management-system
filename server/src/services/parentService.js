const pool = require("../../config/database");

async function getParentResource(user, resource) {
    const children = (await pool.query(`
        SELECT s.id, CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
               sa.admission_number AS student_id, s.enrollment_status,
               cg.class_name, ay.year_label AS academic_year
        FROM guardians g
        JOIN student_guardians sg ON sg.guardian_id = g.id AND sg.school_id = $2
        JOIN students s ON s.id = sg.student_id AND s.deleted_at IS NULL
        LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
        LEFT JOIN student_class_history sch ON sch.student_id = s.id AND sch.end_date IS NULL AND sch.deleted_at IS NULL
        LEFT JOIN class_groups cg ON cg.id = sch.class_group_id
        LEFT JOIN academic_years ay ON ay.id = sch.academic_year_id
        WHERE g.user_id = $1 AND g.school_id = $2 AND g.deleted_at IS NULL
        ORDER BY student_name`, [user.id, user.schoolId])).rows;

    if (resource === "results") {
        const results = (await pool.query(`
            SELECT srs.id, srs.student_id, srs.total_marks, srs.total_possible_marks,
                   srs.average_percentage, srs.overall_grade_letter, srs.class_position,
                   CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
                   ay.year_label AS academic_year, at.term_name, cg.class_name
            FROM student_result_summaries srs
            JOIN students s ON s.id = srs.student_id
            JOIN academic_years ay ON ay.id = srs.academic_year_id
            JOIN academic_terms at ON at.id = srs.academic_term_id
            JOIN class_groups cg ON cg.id = srs.class_group_id
            JOIN guardians g ON g.user_id = $1 AND g.school_id = $2
            JOIN student_guardians sg ON sg.guardian_id = g.id AND sg.student_id = s.id AND sg.can_receive_results = TRUE
            WHERE srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL
            ORDER BY ay.start_date DESC, at.start_date DESC, student_name`, [user.id, user.schoolId])).rows;
        return { role: "parent", resource, userId: user.id, schoolId: user.schoolId, children, results };
    }

    if (resource === "notifications") {
        const notifications = (await pool.query(`
            SELECT nr.id, nb.message_subject AS title, nb.message_body AS message,
                   nb.campaign_type, nb.created_at, nr.delivery_status
            FROM notification_batches nb
            JOIN notification_recipients nr ON nr.notification_batch_id = nb.id
            JOIN guardians g ON g.id = nr.guardian_id
            WHERE g.user_id = $1 AND g.school_id = $2
              AND nb.school_id = $2 AND nb.deleted_at IS NULL
            ORDER BY nb.created_at DESC, nr.created_at DESC`, [user.id, user.schoolId])).rows;
        return { role: "parent", resource, userId: user.id, schoolId: user.schoolId, notifications };
    }

    if (resource === "performance") {
        const selectedId = user.studentId || null;
        const selectedChild = children.find((child) => child.id === selectedId) || children[0] || null;
        if (!selectedChild) return { role: "parent", resource, userId: user.id, schoolId: user.schoolId, children, selectedChild: null, terms: [], subjects: [], statistics: null };

        const [termRows, subjectRows, statsRows] = await Promise.all([
            pool.query(`SELECT srs.id, ay.year_label AS academic_year, at.term_name, srs.average_percentage, srs.overall_grade_letter, srs.class_position, COUNT(*) OVER (PARTITION BY srs.class_group_id, srs.academic_year_id, srs.academic_term_id) AS class_size FROM student_result_summaries srs JOIN academic_years ay ON ay.id = srs.academic_year_id JOIN academic_terms at ON at.id = srs.academic_term_id WHERE srs.student_id = $1 AND srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL ORDER BY ay.start_date, at.start_date`, [selectedChild.id, user.schoolId]),
            pool.query(`SELECT s.subject_name, srsu.percentage_score, srsu.exam_marks, srsu.total_possible_marks, srsu.grade_letter, ay.year_label AS academic_year, at.term_name FROM student_result_subjects srsu JOIN student_result_summaries srs ON srs.id = srsu.result_summary_id JOIN subjects s ON s.id = srsu.subject_id JOIN academic_years ay ON ay.id = srs.academic_year_id JOIN academic_terms at ON at.id = srs.academic_term_id WHERE srs.student_id = $1 AND srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL ORDER BY s.subject_name, ay.start_date DESC, at.start_date DESC`, [selectedChild.id, user.schoolId]),
            pool.query(`SELECT AVG(srs.average_percentage) AS average, MAX(srs.average_percentage) AS highest, MIN(srs.average_percentage) AS lowest, COUNT(*)::INTEGER AS result_count FROM student_result_summaries srs WHERE srs.student_id = $1 AND srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL`, [selectedChild.id, user.schoolId]),
        ]);
        return {
            role: "parent", resource, userId: user.id, schoolId: user.schoolId, children, selectedChild,
            terms: termRows.rows.map((row) => ({ ...row, average_percentage: Number(row.average_percentage), class_position: row.class_position || null, class_size: Number(row.class_size || 0) })),
            subjects: subjectRows.rows.map((row) => ({ ...row, percentage_score: Number(row.percentage_score), exam_marks: Number(row.exam_marks), total_possible_marks: Number(row.total_possible_marks) })),
            statistics: statsRows.rows[0] ? { average: Number(statsRows.rows[0].average || 0), highest: Number(statsRows.rows[0].highest || 0), lowest: Number(statsRows.rows[0].lowest || 0), resultCount: statsRows.rows[0].result_count } : null,
        };
    }

    if (resource === "dashboard") {
        const selectedId = user.studentId || null;
        const selectedChild = children.find((child) => child.id === selectedId) || children[0] || null;
        const emptyDashboard = {
            role: "parent", resource, userId: user.id, schoolId: user.schoolId,
            school: null, academicYear: null, children, selectedChild: null,
            stats: { averageScore: 0, overallGrade: "-", classPosition: "-", classSize: 0, subjectCount: 0 },
            latestResults: [], performance: { currentAverage: 0, previousAverage: 0, trend: 0 }, notifications: [],
        };
        if (!selectedChild) return emptyDashboard;

        const [schoolResult, summaryResult, resultRows, notificationRows] = await Promise.all([
            pool.query(`SELECT school_name FROM schools WHERE id = $1 LIMIT 1`, [user.schoolId]),
            pool.query(`SELECT srs.average_percentage, srs.overall_grade_letter, srs.class_position, COUNT(*) OVER (PARTITION BY srs.class_group_id) AS class_size, ay.year_label AS academic_year, cg.class_name FROM student_result_summaries srs JOIN academic_years ay ON ay.id = srs.academic_year_id JOIN class_groups cg ON cg.id = srs.class_group_id WHERE srs.student_id = $1 AND srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL ORDER BY ay.start_date DESC, srs.updated_at DESC LIMIT 1`, [selectedChild.id, user.schoolId]),
            pool.query(`SELECT srsu.subject_id, s.subject_name, srsu.exam_marks, srsu.grade_letter, srsu.percentage_score, srs.class_position, at.term_name FROM student_result_subjects srsu JOIN student_result_summaries srs ON srs.id = srsu.result_summary_id JOIN subjects s ON s.id = srsu.subject_id JOIN academic_terms at ON at.id = srs.academic_term_id WHERE srs.student_id = $1 AND srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL ORDER BY srs.updated_at DESC, s.subject_name LIMIT 8`, [selectedChild.id, user.schoolId]),
            pool.query(`SELECT DISTINCT ON (nb.id) nb.id, nb.message_subject AS title, nb.message_body, nb.created_at FROM notification_batches nb JOIN notification_recipients nr ON nr.notification_batch_id = nb.id JOIN guardians g ON g.id = nr.guardian_id WHERE g.user_id = $1 AND g.school_id = $2 AND nb.deleted_at IS NULL ORDER BY nb.id, nb.created_at DESC`, [user.id, user.schoolId]),
        ]);
        const summary = summaryResult.rows[0];
        const averages = (await pool.query(`SELECT srs.average_percentage FROM student_result_summaries srs WHERE srs.student_id = $1 AND srs.school_id = $2 AND srs.is_published = TRUE AND srs.deleted_at IS NULL ORDER BY srs.updated_at DESC LIMIT 2`, [selectedChild.id, user.schoolId])).rows;
        const currentAverage = Number(averages[0]?.average_percentage || 0);
        const previousAverage = Number(averages[1]?.average_percentage || 0);
        return {
            ...emptyDashboard,
            school: schoolResult.rows[0] ? { name: schoolResult.rows[0].school_name } : null,
            academicYear: summary?.academic_year || selectedChild.academic_year || null,
            selectedChild,
            stats: {
                averageScore: Number(summary?.average_percentage || 0), overallGrade: summary?.overall_grade_letter || "-",
                classPosition: summary?.class_position ? `${summary.class_position}th` : "-", classSize: Number(summary?.class_size || 0),
                subjectCount: resultRows.rows.length,
            },
            latestResults: resultRows.rows.map((row) => ({ subject: row.subject_name, marks: Number(row.exam_marks), grade: row.grade_letter || "-", position: row.class_position ? `${row.class_position}th` : "-" })),
            performance: { currentAverage, previousAverage, trend: Number((currentAverage - previousAverage).toFixed(2)) },
            notifications: notificationRows.rows.map((row) => ({ description: row.message_body, time: row.created_at, badge: row.title || "Notice", badgeTone: "info" })),
        };
    }

    return { role: "parent", resource, userId: user.id, schoolId: user.schoolId, children, items: [] };
}

module.exports = { getParentResource };