const pool = require("../../../config/database");

async function getAssignedClasses(user) {
    const result = await pool.query(
        `
        WITH teacher_assignments AS (
            SELECT
                tsa.class_group_id,
                tsa.academic_year_id
            FROM teachers t
            INNER JOIN teacher_subject_assignments tsa
                ON tsa.teacher_id = t.id
                AND tsa.school_id = t.school_id
                AND tsa.deleted_at IS NULL
            WHERE t.user_id = $1
              AND t.school_id = $2
              AND t.deleted_at IS NULL

            UNION

            SELECT
                tca.class_group_id,
                tca.academic_year_id
            FROM teachers t
            INNER JOIN teacher_class_assignments tca
                ON tca.teacher_id = t.id
                AND tca.school_id = t.school_id
                AND tca.is_active = TRUE
                AND tca.deleted_at IS NULL
            WHERE t.user_id = $1
              AND t.school_id = $2
              AND t.deleted_at IS NULL
        )
        SELECT
            cg.id,
            cg.class_code,
            cg.class_name,
            fl.form_name,
            st.stream_name,
            COUNT(DISTINCT CASE
                WHEN sch.start_date <= CURRENT_DATE
                 AND (sch.end_date IS NULL OR sch.end_date >= CURRENT_DATE)
                 AND s.enrollment_status = 'active'
                THEN sch.student_id
            END)::INTEGER AS student_count
        FROM teacher_assignments ta
        INNER JOIN class_groups cg
            ON cg.id = ta.class_group_id
            AND cg.school_id = $2
            AND cg.deleted_at IS NULL
            AND cg.is_active = TRUE
        INNER JOIN form_levels fl
            ON fl.id = cg.form_level_id
            AND fl.deleted_at IS NULL
        LEFT JOIN streams st
            ON st.id = cg.stream_id
            AND st.deleted_at IS NULL
        LEFT JOIN student_class_history sch
            ON sch.class_group_id = cg.id
            AND sch.academic_year_id = ta.academic_year_id
            AND sch.school_id = $2
            AND sch.deleted_at IS NULL
        LEFT JOIN students s
            ON s.id = sch.student_id
            AND s.school_id = $2
            AND s.deleted_at IS NULL
        GROUP BY cg.id, cg.class_code, cg.class_name, fl.form_name, fl.sort_order, st.stream_name
        ORDER BY fl.sort_order, cg.class_name
        `,
        [user.id, user.schoolId]
    );

    return result.rows.map((row) => ({
        id: row.id,
        classCode: row.class_code,
        className: row.class_name,
        formName: row.form_name,
        streamName: row.stream_name,
        studentCount: Number(row.student_count || 0),
    }));
}

module.exports = { getAssignedClasses };
