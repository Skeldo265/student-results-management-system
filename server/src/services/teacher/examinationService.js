const pool = require("../../../config/database");

const assignmentJoin = `
    INNER JOIN teachers t
        ON t.user_id = $1
        AND t.school_id = e.school_id
        AND t.deleted_at IS NULL
    INNER JOIN teacher_subject_assignments tsa
        ON tsa.teacher_id = t.id
        AND tsa.class_group_id = e.class_group_id
        AND tsa.subject_id = es.subject_id
        AND tsa.academic_year_id = e.academic_year_id
        AND tsa.school_id = e.school_id
        AND tsa.deleted_at IS NULL
`;

function mapExamination(row) {
    return {
        id: row.exam_id,
        name: row.exam_name,
        code: row.exam_code,
        academicYear: row.academic_year,
        term: row.term_name,
        status: row.exam_status,
        examDate: row.exam_date,
        class: { id: row.class_id, name: row.class_name },
        subject: { id: row.subject_id, code: row.subject_code, name: row.subject_name },
        examSubjectId: row.exam_subject_id,
        maxMarks: Number(row.max_marks),
        academicYearId: row.academic_year_id,
    };
}

async function getAssignedExaminations(user) {
    const result = await pool.query(
        `SELECT DISTINCT e.id AS exam_id, e.exam_code, e.exam_name, e.exam_date, e.status AS exam_status,
                ay.id AS academic_year_id, ay.year_label AS academic_year, at.term_name, cg.id AS class_id, cg.class_name,
                es.id AS exam_subject_id, es.max_marks, s.id AS subject_id, s.subject_code, s.subject_name
         FROM exams e
         INNER JOIN exam_subjects es ON es.exam_id = e.id AND es.school_id = e.school_id AND es.deleted_at IS NULL
         ${assignmentJoin}
         INNER JOIN academic_years ay ON ay.id = e.academic_year_id AND ay.deleted_at IS NULL
         INNER JOIN academic_terms at ON at.id = e.academic_term_id AND at.deleted_at IS NULL
         INNER JOIN class_groups cg ON cg.id = e.class_group_id AND cg.deleted_at IS NULL
         INNER JOIN subjects s ON s.id = es.subject_id AND s.deleted_at IS NULL
         WHERE e.school_id = $2 AND e.deleted_at IS NULL
         ORDER BY e.exam_date DESC NULLS LAST, e.exam_name, cg.class_name, s.subject_name`,
        [user.id, user.schoolId]
    );
    return result.rows.map(mapExamination);
}

async function getAssignedExamination(user, examId) {
    const result = await pool.query(
        `SELECT DISTINCT e.id AS exam_id, e.exam_code, e.exam_name, e.exam_date, e.status AS exam_status,
                ay.id AS academic_year_id, ay.year_label AS academic_year, at.term_name, cg.id AS class_id, cg.class_name,
                es.id AS exam_subject_id, es.max_marks, s.id AS subject_id, s.subject_code, s.subject_name
         FROM exams e
         INNER JOIN exam_subjects es ON es.exam_id = e.id AND es.school_id = e.school_id AND es.deleted_at IS NULL
         ${assignmentJoin}
         INNER JOIN academic_years ay ON ay.id = e.academic_year_id AND ay.deleted_at IS NULL
         INNER JOIN academic_terms at ON at.id = e.academic_term_id AND at.deleted_at IS NULL
         INNER JOIN class_groups cg ON cg.id = e.class_group_id AND cg.deleted_at IS NULL
         INNER JOIN subjects s ON s.id = es.subject_id AND s.deleted_at IS NULL
         WHERE e.id = $3 AND e.school_id = $2 AND e.deleted_at IS NULL
         ORDER BY s.subject_name`,
        [user.id, user.schoolId, examId]
    );
    return result.rows.map(mapExamination);
}

async function getMarkEntry(user, examId, examSubjectId) {
    const context = await getAssignedExamination(user, examId);
    const examination = context.find((item) => item.examSubjectId === examSubjectId);
    if (!examination) return null;

    const result = await pool.query(
        `SELECT st.id AS student_id, CONCAT_WS(' ', st.first_name, st.middle_name, st.last_name) AS student_name,
                sa.admission_number AS student_number, sm.raw_score, sm.is_absent, sm.remark,
                COALESCE(mes.status, 'draft') AS submission_status
         FROM student_class_history sch
         INNER JOIN students st ON st.id = sch.student_id AND st.school_id = $2 AND st.deleted_at IS NULL
         LEFT JOIN student_admissions sa ON sa.student_id = st.id AND sa.deleted_at IS NULL
         LEFT JOIN student_marks sm ON sm.student_id = st.id AND sm.exam_subject_id = $3 AND sm.deleted_at IS NULL
         LEFT JOIN teachers t ON t.user_id = $1 AND t.school_id = $2 AND t.deleted_at IS NULL
         LEFT JOIN mark_entry_submissions mes ON mes.exam_subject_id = $3 AND mes.teacher_id = t.id
         WHERE sch.class_group_id = $4 AND sch.academic_year_id = $5 AND sch.school_id = $2
           AND sch.start_date <= CURRENT_DATE AND (sch.end_date IS NULL OR sch.end_date >= CURRENT_DATE)
           AND sch.deleted_at IS NULL AND st.enrollment_status = 'active'
         ORDER BY st.last_name, st.first_name`,
        [user.id, user.schoolId, examSubjectId, examination.class.id, examination.academicYearId]
    );

    return {
        examination,
        markEntryOpen: examination.status === "active",
        submissionStatus: result.rows[0]?.submission_status || "draft",
        students: result.rows.map((row) => ({
            id: row.student_id,
            name: row.student_name,
            studentNumber: row.student_number,
            rawScore: row.raw_score === null ? "" : Number(row.raw_score),
            isAbsent: row.is_absent,
            remark: row.remark || "",
        })),
    };
}

module.exports = { getAssignedExaminations, getAssignedExamination, getMarkEntry };
