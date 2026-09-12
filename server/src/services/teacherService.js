const pool = require("../../config/database");

async function getTeacherResource(user, resource) {
    if (resource === "students") {
        const result = await pool.query(`
            SELECT DISTINCT s.id, CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
                   sa.admission_number AS student_id, cg.class_name
            FROM teachers t
            JOIN teacher_class_assignments tca ON tca.teacher_id = t.id AND tca.school_id = $2 AND tca.is_active = TRUE AND tca.deleted_at IS NULL
            JOIN student_class_history sch ON sch.class_group_id = tca.class_group_id AND sch.academic_year_id = tca.academic_year_id AND sch.end_date IS NULL AND sch.deleted_at IS NULL
            JOIN students s ON s.id = sch.student_id AND s.school_id = $2 AND s.deleted_at IS NULL
            LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
            JOIN class_groups cg ON cg.id = sch.class_group_id
            WHERE t.user_id = $1 AND t.school_id = $2 AND t.deleted_at IS NULL
            ORDER BY student_name`, [user.id, user.schoolId]);
        return { role: "teacher", resource, userId: user.id, schoolId: user.schoolId, items: result.rows };
    }
    return {
        role: "teacher",
        resource,
        userId: user.id,
        schoolId: user.schoolId,
        items: [],
    };
}

module.exports = { getTeacherResource };