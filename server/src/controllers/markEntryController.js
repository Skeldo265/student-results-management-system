const pool = require("../../config/database");

async function getTeacherMarkWorkspace(req, res) {
    try {
        const result = await pool.query(
            `SELECT e.id AS exam_id, e.exam_name, e.status AS exam_status,
                    es.id AS exam_subject_id, es.max_marks, s.subject_name,
                    cg.id AS class_group_id, cg.class_name,
                    mes.id AS submission_id, COALESCE(mes.status, 'draft') AS submission_status,
                    st.id AS student_id, st.first_name, st.middle_name, st.last_name,
                    sa.admission_number AS student_number, sm.raw_score, sm.is_absent, sm.remark
             FROM teachers t
             JOIN teacher_subject_assignments tsa ON tsa.teacher_id = t.id AND tsa.school_id = t.school_id AND tsa.deleted_at IS NULL
             JOIN exams e ON e.class_group_id = tsa.class_group_id AND e.academic_year_id = tsa.academic_year_id AND e.school_id = tsa.school_id AND e.deleted_at IS NULL
             JOIN exam_subjects es ON es.exam_id = e.id AND es.subject_id = tsa.subject_id AND es.school_id = t.school_id AND es.deleted_at IS NULL
             JOIN subjects s ON s.id = es.subject_id
             JOIN class_groups cg ON cg.id = e.class_group_id
             JOIN student_class_history sch ON sch.class_group_id = cg.id AND sch.academic_year_id = e.academic_year_id AND sch.school_id = t.school_id AND sch.deleted_at IS NULL AND sch.end_date IS NULL
             JOIN students st ON st.id = sch.student_id AND st.deleted_at IS NULL
             LEFT JOIN student_admissions sa ON sa.student_id = st.id AND sa.deleted_at IS NULL
             LEFT JOIN mark_entry_submissions mes ON mes.exam_subject_id = es.id AND mes.teacher_id = t.id
             LEFT JOIN student_marks sm ON sm.exam_subject_id = es.id AND sm.student_id = st.id AND sm.deleted_at IS NULL
             WHERE t.user_id = $1 AND t.school_id = $2 AND t.deleted_at IS NULL
               AND e.status IN ('active', 'scheduled')
             ORDER BY e.exam_date NULLS LAST, cg.class_name, s.subject_name, st.last_name, st.first_name`,
            [req.user.id, req.user.schoolId]
        );

        const groups = new Map();
        for (const row of result.rows) {
            const key = row.exam_subject_id;
            if (!groups.has(key)) {
                groups.set(key, {
                    examId: row.exam_id,
                    examName: row.exam_name,
                    examStatus: row.exam_status,
                    examSubjectId: row.exam_subject_id,
                    subjectName: row.subject_name,
                    classGroupId: row.class_group_id,
                    className: row.class_name,
                    maxMarks: Number(row.max_marks),
                    submissionId: row.submission_id,
                    submissionStatus: row.submission_status,
                    students: [],
                });
            }
            groups.get(key).students.push({
                id: row.student_id,
                studentNumber: row.student_number,
                name: [row.first_name, row.middle_name, row.last_name].filter(Boolean).join(" "),
                rawScore: row.raw_score === null ? "" : Number(row.raw_score),
                isAbsent: row.is_absent,
                remark: row.remark || "",
            });
        }
        return res.json({ success: true, data: { workspaces: [...groups.values()] } });
    } catch (error) {
        console.error("Get teacher mark workspace error:", error);
        return res.status(500).json({ success: false, message: "Unable to load mark-entry workspaces." });
    }
}

async function saveTeacherMarks(req, res) {
    const { marks = [], submit = false } = req.body;
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const context = await client.query(
            `SELECT es.id, es.max_marks, e.status, t.id AS teacher_id
             FROM exam_subjects es JOIN exams e ON e.id = es.exam_id
             JOIN teachers t ON t.school_id = e.school_id
             JOIN teacher_subject_assignments tsa ON tsa.teacher_id = t.id AND tsa.class_group_id = e.class_group_id AND tsa.subject_id = es.subject_id AND tsa.academic_year_id = e.academic_year_id AND tsa.school_id = e.school_id AND tsa.deleted_at IS NULL
             WHERE es.id = $1 AND e.school_id = $2 AND t.user_id = $3 AND es.deleted_at IS NULL AND e.deleted_at IS NULL
             LIMIT 1`,
            [req.params.examSubjectId, req.user.schoolId, req.user.id]
        );
        const record = context.rows[0];
        if (!record) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Mark-entry assignment not found." });
        }
        if (record.status !== "active") {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "This examination is not open for mark entry." });
        }

        for (const mark of marks) {
            if (!mark.studentId) continue;
            const score = mark.isAbsent || mark.rawScore === "" || mark.rawScore === null ? null : Number(mark.rawScore);
            if (score !== null && (!Number.isFinite(score) || score < 0 || score > Number(record.max_marks))) {
                await client.query("ROLLBACK");
                return res.status(400).json({ success: false, message: `Each mark must be between 0 and ${record.max_marks}.` });
            }
            await client.query(
                `INSERT INTO student_marks (school_id, exam_subject_id, student_id, teacher_id, raw_score, is_absent, remark, entered_by_user_id, updated_by_user_id)
                 SELECT $1, $2, st.id, $3, $4, $5, $6, $7, $7 FROM students st WHERE st.id = $8 AND st.school_id = $1 AND st.deleted_at IS NULL
                 ON CONFLICT (exam_subject_id, student_id) DO UPDATE SET raw_score = EXCLUDED.raw_score, is_absent = EXCLUDED.is_absent, remark = EXCLUDED.remark, teacher_id = EXCLUDED.teacher_id, updated_by_user_id = EXCLUDED.updated_by_user_id, updated_at = NOW(), deleted_at = NULL`,
                [req.user.schoolId, req.params.examSubjectId, record.teacher_id, score, Boolean(mark.isAbsent), mark.remark || null, req.user.id, mark.studentId]
            );
        }
        await client.query(
            `INSERT INTO mark_entry_submissions (school_id, exam_subject_id, teacher_id, status, submitted_at)
             VALUES ($1, $2, $3, $4, CASE WHEN $4 = 'submitted' THEN NOW() ELSE NULL END)
             ON CONFLICT (exam_subject_id, teacher_id) DO UPDATE SET status = EXCLUDED.status, submitted_at = EXCLUDED.submitted_at, returned_reason = NULL, updated_at = NOW()`,
            [req.user.schoolId, req.params.examSubjectId, record.teacher_id, submit ? "submitted" : "draft"]
        );
        await client.query("COMMIT");
        return res.json({ success: true, message: submit ? "Marks submitted for review." : "Marks saved as draft." });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Save teacher marks error:", error);
        return res.status(500).json({ success: false, message: "Unable to save marks." });
    } finally { client.release(); }
}

async function getAdminMarkProgress(req, res) {
    try {
        const result = await pool.query(
            `SELECT es.id AS exam_subject_id, s.subject_name, cg.class_name, es.max_marks,
                    t.id AS teacher_id, CONCAT_WS(' ', t.first_name, t.last_name) AS teacher_name,
                    COUNT(DISTINCT sch.student_id)::INTEGER AS expected_count,
                    COUNT(DISTINCT CASE WHEN sm.raw_score IS NOT NULL OR sm.is_absent THEN sm.student_id END)::INTEGER AS entered_count,
                    COALESCE(mes.status, 'not_started') AS submission_status, mes.id AS submission_id
             FROM exams e JOIN exam_subjects es ON es.exam_id = e.id AND es.deleted_at IS NULL
             JOIN subjects s ON s.id = es.subject_id JOIN class_groups cg ON cg.id = e.class_group_id
             LEFT JOIN teacher_subject_assignments tsa ON tsa.class_group_id = e.class_group_id AND tsa.subject_id = es.subject_id AND tsa.academic_year_id = e.academic_year_id AND tsa.school_id = e.school_id AND tsa.deleted_at IS NULL
             LEFT JOIN teachers t ON t.id = tsa.teacher_id AND t.deleted_at IS NULL
             LEFT JOIN student_class_history sch ON sch.class_group_id = e.class_group_id AND sch.academic_year_id = e.academic_year_id AND sch.school_id = e.school_id AND sch.deleted_at IS NULL AND sch.end_date IS NULL
             LEFT JOIN student_marks sm ON sm.exam_subject_id = es.id AND sm.student_id = sch.student_id AND sm.deleted_at IS NULL
             LEFT JOIN mark_entry_submissions mes ON mes.exam_subject_id = es.id AND mes.teacher_id = t.id
             WHERE e.id = $1 AND e.school_id = $2 AND e.deleted_at IS NULL
             GROUP BY es.id, s.subject_name, cg.class_name, es.max_marks, t.id, t.first_name, t.last_name, mes.status, mes.id
             ORDER BY s.subject_name`,
            [req.params.examId, req.user.schoolId]
        );
        return res.json({ success: true, data: { progress: result.rows } });
    } catch (error) {
        console.error("Get admin mark progress error:", error);
        return res.status(500).json({ success: false, message: "Unable to load mark-entry progress." });
    }
}

async function reopenMarks(req, res) {
    try {
        const result = await pool.query(`UPDATE mark_entry_submissions mes SET status = 'returned', returned_reason = $3, reviewed_at = NOW(), reviewed_by_user_id = $4, updated_at = NOW() FROM exam_subjects es JOIN exams e ON e.id = es.exam_id WHERE mes.id = $1 AND mes.exam_subject_id = es.id AND e.school_id = $2 RETURNING mes.id`, [req.params.submissionId, req.user.schoolId, req.body.reason || "Returned by administrator for correction.", req.user.id]);
        if (!result.rows.length) return res.status(404).json({ success: false, message: "Mark submission not found." });
        return res.json({ success: true, message: "Marks returned to the teacher for correction." });
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to reopen marks." }); }
}

module.exports = { getTeacherMarkWorkspace, saveTeacherMarks, getAdminMarkProgress, reopenMarks };
