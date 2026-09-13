const pool = require("../../../config/database");

async function getAssignedSubjects(user) {
    const result = await pool.query(
        `
        SELECT
            s.id,
            s.subject_code,
            s.subject_name,
            COALESCE(
                json_agg(
                    json_build_object(
                        'id', cg.id,
                        'classCode', cg.class_code,
                        'className', cg.class_name,
                        'formName', fl.form_name,
                        'streamName', st.stream_name,
                        'academicYear', ay.year_label
                    )
                    ORDER BY ay.start_date DESC, cg.class_name
                ) FILTER (WHERE cg.id IS NOT NULL),
                '[]'::json
            ) AS classes
        FROM teachers t
        INNER JOIN teacher_subject_assignments tsa
            ON tsa.teacher_id = t.id
            AND tsa.school_id = t.school_id
            AND tsa.deleted_at IS NULL
        INNER JOIN subjects s
            ON s.id = tsa.subject_id
            AND s.school_id = tsa.school_id
            AND s.deleted_at IS NULL
            AND s.is_active = TRUE
        INNER JOIN class_groups cg
            ON cg.id = tsa.class_group_id
            AND cg.school_id = tsa.school_id
            AND cg.deleted_at IS NULL
            AND cg.is_active = TRUE
        INNER JOIN form_levels fl
            ON fl.id = cg.form_level_id
            AND fl.deleted_at IS NULL
        LEFT JOIN streams st
            ON st.id = cg.stream_id
            AND st.deleted_at IS NULL
        INNER JOIN academic_years ay
            ON ay.id = tsa.academic_year_id
            AND ay.school_id = tsa.school_id
            AND ay.deleted_at IS NULL
        WHERE t.user_id = $1
          AND t.school_id = $2
          AND t.deleted_at IS NULL
        GROUP BY s.id, s.subject_code, s.subject_name
        ORDER BY s.subject_name
        `,
        [user.id, user.schoolId]
    );

    return result.rows.map((row) => ({
        id: row.id,
        subjectCode: row.subject_code,
        subjectName: row.subject_name,
        classes: row.classes || [],
    }));
}

module.exports = { getAssignedSubjects };
