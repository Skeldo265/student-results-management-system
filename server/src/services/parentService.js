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

    return { role: "parent", resource, userId: user.id, schoolId: user.schoolId, children, items: [] };
}

module.exports = { getParentResource };