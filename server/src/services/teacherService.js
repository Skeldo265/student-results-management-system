const pool = require("../../config/database");

async function getTeacherResource(user, resource) {
    if (resource === "students") {
        const result = await pool.query(`
            WITH teacher_assignments AS (
                SELECT tsa.class_group_id, tsa.academic_year_id
                FROM teachers t
                JOIN teacher_subject_assignments tsa
                    ON tsa.teacher_id = t.id
                    AND tsa.school_id = t.school_id
                    AND tsa.deleted_at IS NULL
                WHERE t.user_id = $1
                  AND t.school_id = $2
                  AND t.deleted_at IS NULL
                UNION
                SELECT tca.class_group_id, tca.academic_year_id
                FROM teachers t
                JOIN teacher_class_assignments tca
                    ON tca.teacher_id = t.id
                    AND tca.school_id = t.school_id
                    AND tca.is_active = TRUE
                    AND tca.deleted_at IS NULL
                WHERE t.user_id = $1
                  AND t.school_id = $2
                  AND t.deleted_at IS NULL
            )
            SELECT DISTINCT
                   s.id,
                   CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
                   s.first_name,
                   s.middle_name,
                   s.last_name,
                   s.gender,
                   s.date_of_birth,
                   s.admission_date,
                   s.enrollment_status,
                   sa.admission_number AS student_id,
                   cg.id AS class_id,
                   cg.class_code,
                   cg.class_name,
                   fl.form_name,
                   st.stream_name,
                   ay.year_label AS academic_year
            FROM teacher_assignments ta
            JOIN student_class_history sch
                ON sch.class_group_id = ta.class_group_id
                AND sch.academic_year_id = ta.academic_year_id
                AND sch.school_id = $2
                AND sch.start_date <= CURRENT_DATE
                AND (sch.end_date IS NULL OR sch.end_date >= CURRENT_DATE)
                AND sch.deleted_at IS NULL
            JOIN students s ON s.id = sch.student_id AND s.school_id = $2 AND s.deleted_at IS NULL
            LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
            JOIN class_groups cg ON cg.id = ta.class_group_id AND cg.school_id = $2 AND cg.deleted_at IS NULL
            JOIN form_levels fl ON fl.id = cg.form_level_id AND fl.deleted_at IS NULL
            LEFT JOIN streams st ON st.id = cg.stream_id AND st.deleted_at IS NULL
            JOIN academic_years ay ON ay.id = ta.academic_year_id AND ay.deleted_at IS NULL
            WHERE s.enrollment_status = 'active'
            ORDER BY fl.sort_order, cg.class_name, student_name`, [user.id, user.schoolId]);

        const classMap = new Map();
        for (const student of result.rows) {
            if (!classMap.has(student.class_id)) {
                classMap.set(student.class_id, {
                    id: student.class_id,
                    classCode: student.class_code,
                    className: student.class_name,
                    formName: student.form_name,
                    streamName: student.stream_name,
                    academicYear: student.academic_year,
                    students: [],
                });
            }
            classMap.get(student.class_id).students.push({
                id: student.id,
                name: student.student_name,
                studentId: student.student_id,
                firstName: student.first_name,
                middleName: student.middle_name,
                lastName: student.last_name,
                gender: student.gender,
                dateOfBirth: student.date_of_birth,
                admissionDate: student.admission_date,
                enrollmentStatus: student.enrollment_status,
            });
        }

        const classes = [...classMap.values()];
        return { role: "teacher", resource, userId: user.id, schoolId: user.schoolId, items: result.rows, classes };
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