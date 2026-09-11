const pool = require("../../config/database");

function value(input) {
    return typeof input === "string" ? input.trim() : input;
}

async function getExaminationSetupOptions(req, res) {
    try {
        const [years, terms, classes, subjects, types] = await Promise.all([
            pool.query(`SELECT id, year_label FROM academic_years WHERE school_id = $1 AND deleted_at IS NULL ORDER BY start_date DESC`, [req.user.schoolId]),
            pool.query(`SELECT id, academic_year_id, term_number, term_name, start_date, end_date FROM academic_terms WHERE deleted_at IS NULL AND academic_year_id IN (SELECT id FROM academic_years WHERE school_id = $1) ORDER BY start_date`, [req.user.schoolId]),
            pool.query(`SELECT cg.id, cg.class_name, cg.academic_year_id, ay.year_label AS academic_year FROM class_groups cg JOIN academic_years ay ON ay.id = cg.academic_year_id WHERE cg.school_id = $1 AND cg.deleted_at IS NULL AND cg.is_active = TRUE ORDER BY ay.start_date DESC, cg.class_name`, [req.user.schoolId]),
            pool.query(`SELECT id, subject_code, subject_name FROM subjects WHERE school_id = $1 AND deleted_at IS NULL AND is_active = TRUE ORDER BY subject_name`, [req.user.schoolId]),
            pool.query(`SELECT id, type_code, type_name FROM exam_types WHERE school_id = $1 AND deleted_at IS NULL AND is_active = TRUE ORDER BY type_name`, [req.user.schoolId]),
        ]);
        return res.json({ success: true, data: { academicYears: years.rows, terms: terms.rows, classes: classes.rows, subjects: subjects.rows, examTypes: types.rows } });
    } catch (error) {
        console.error("Get examination setup options error:", error);
        return res.status(500).json({ success: false, message: "Unable to load examination setup." });
    }
}

async function listExaminations(req, res) {
    try {
        const result = await pool.query(
            `SELECT e.id, e.exam_code, e.exam_name, e.exam_date, e.status, e.results_locked,
                    ay.year_label AS academic_year, at.term_name, cg.class_name,
                    et.type_name, COUNT(DISTINCT es.id)::INTEGER AS subject_count
             FROM exams e
             JOIN academic_years ay ON ay.id = e.academic_year_id
             JOIN academic_terms at ON at.id = e.academic_term_id
             JOIN class_groups cg ON cg.id = e.class_group_id
             JOIN exam_types et ON et.id = e.exam_type_id
             LEFT JOIN exam_subjects es ON es.exam_id = e.id AND es.deleted_at IS NULL
             WHERE e.school_id = $1 AND e.deleted_at IS NULL
             GROUP BY e.id, ay.year_label, at.term_name, cg.class_name, et.type_name
             ORDER BY e.exam_date DESC NULLS LAST, e.created_at DESC`,
            [req.user.schoolId]
        );
        return res.json({ success: true, data: { examinations: result.rows } });
    } catch (error) {
        console.error("List examinations error:", error);
        return res.status(500).json({ success: false, message: "Unable to load examinations." });
    }
}

async function createTerm(req, res) {
    const { academicYearId, termNumber, termName, startDate, endDate } = req.body;
    if (!academicYearId || !termNumber || !value(termName) || !startDate || !endDate) return res.status(400).json({ success: false, message: "Academic year, term number, name, and dates are required." });
    try {
        const result = await pool.query(
            `INSERT INTO academic_terms (academic_year_id, term_number, term_name, start_date, end_date)
             SELECT id, $2, $3, $4, $5 FROM academic_years WHERE id = $1 AND school_id = $6 AND deleted_at IS NULL
             RETURNING id, academic_year_id, term_number, term_name, start_date, end_date`,
            [academicYearId, Number(termNumber), value(termName), startDate, endDate, req.user.schoolId]
        );
        if (!result.rows.length) return res.status(400).json({ success: false, message: "Choose a valid academic year." });
        return res.status(201).json({ success: true, data: result.rows[0], message: "Academic term created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That term already exists for the academic year." });
        if (error.code === "23514") return res.status(400).json({ success: false, message: "Term dates or term number are invalid." });
        console.error("Create academic term error:", error);
        return res.status(500).json({ success: false, message: "Unable to create academic term." });
    }
}

async function createExamType(req, res) {
    const { typeName, typeCode, assessmentKind = "custom" } = req.body;
    if (!value(typeName)) return res.status(400).json({ success: false, message: "Examination type name is required." });
    if (!["continuous_assessment", "mid_term", "final_exam", "mock_exam", "placement", "custom"].includes(assessmentKind)) return res.status(400).json({ success: false, message: "Choose a valid assessment kind." });
    try {
        const result = await pool.query(`INSERT INTO exam_types (school_id, type_code, type_name, assessment_kind) VALUES ($1, COALESCE(NULLIF($2, ''), UPPER(REGEXP_REPLACE($3, '[^A-Za-z0-9]+', '-', 'g'))), $3, $4) RETURNING id, type_code, type_name, assessment_kind`, [req.user.schoolId, value(typeCode), value(typeName), assessmentKind]);
        return res.status(201).json({ success: true, data: result.rows[0], message: "Examination type created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That examination type already exists." });
        return res.status(500).json({ success: false, message: "Unable to create examination type." });
    }
}

async function createExamination(req, res) {
    const { examName, examCode, academicYearId, academicTermId, classGroupId, examTypeId, examDate, status = "draft", totalPossibleMarks = 100, passMark, weightPercent = 0, description } = req.body;
    if (![examName, academicYearId, academicTermId, classGroupId, examTypeId].every(Boolean)) return res.status(400).json({ success: false, message: "Name, academic year, term, class, and examination type are required." });
    if (!['draft', 'scheduled', 'active', 'locked', 'published', 'archived'].includes(status)) return res.status(400).json({ success: false, message: "Choose a valid examination status." });
    try {
        const result = await pool.query(
            `INSERT INTO exams
                (school_id, academic_year_id, academic_term_id, class_group_id, exam_type_id, exam_code, exam_name, exam_date, total_possible_marks, pass_mark, weight_percent, status, created_by_user_id)
             SELECT $1, ay.id, at.id, cg.id, et.id, COALESCE(NULLIF($6, ''), UPPER(REGEXP_REPLACE($2, '[^A-Za-z0-9]+', '-', 'g'))), $2, $7, $8, $9, $10, $11, $12
             FROM academic_years ay JOIN academic_terms at ON at.id = $4 AND at.academic_year_id = ay.id
             JOIN class_groups cg ON cg.id = $5 AND cg.academic_year_id = ay.id AND cg.school_id = $1
             JOIN exam_types et ON et.id = $3 AND et.school_id = $1
             WHERE ay.id = $13 AND ay.school_id = $1 AND ay.deleted_at IS NULL
             RETURNING id`,
            [req.user.schoolId, value(examName), examTypeId, academicTermId, classGroupId, value(examCode), examDate || null, Number(totalPossibleMarks), passMark || null, Number(weightPercent), status, req.user.id, academicYearId]
        );
        if (!result.rows.length) return res.status(400).json({ success: false, message: "Choose matching academic year, term, class, and examination type records." });
        return res.status(201).json({ success: true, data: { id: result.rows[0].id }, message: "Examination created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That examination code already exists." });
        if (error.code === "23514") return res.status(400).json({ success: false, message: "Check examination marks, weight, status, or dates." });
        console.error("Create examination error:", error);
        return res.status(500).json({ success: false, message: "Unable to create examination." });
    }
}

async function getExamination(req, res) {
    try {
        const exam = await pool.query(`SELECT e.*, ay.year_label AS academic_year, at.term_name, cg.class_name, et.type_name FROM exams e JOIN academic_years ay ON ay.id = e.academic_year_id JOIN academic_terms at ON at.id = e.academic_term_id JOIN class_groups cg ON cg.id = e.class_group_id JOIN exam_types et ON et.id = e.exam_type_id WHERE e.id = $1 AND e.school_id = $2 AND e.deleted_at IS NULL`, [req.params.examId, req.user.schoolId]);
        if (!exam.rows[0]) return res.status(404).json({ success: false, message: "Examination not found." });
        const subjects = await pool.query(`SELECT es.id, es.subject_id, es.max_marks, es.pass_mark, es.weight_percent, es.is_optional, s.subject_code, s.subject_name FROM exam_subjects es JOIN subjects s ON s.id = es.subject_id WHERE es.exam_id = $1 AND es.school_id = $2 AND es.deleted_at IS NULL ORDER BY s.subject_name`, [req.params.examId, req.user.schoolId]);
        return res.json({ success: true, data: { examination: exam.rows[0], subjects: subjects.rows } });
    } catch (error) {
        console.error("Get examination error:", error);
        return res.status(500).json({ success: false, message: "Unable to load examination details." });
    }
}

async function addExamSubject(req, res) {
    const { subjectId, maxMarks = 100, passMark, weightPercent = 0, isOptional = false } = req.body;
    if (!subjectId || Number(maxMarks) <= 0) return res.status(400).json({ success: false, message: "Subject and positive maximum marks are required." });
    try {
        const result = await pool.query(`INSERT INTO exam_subjects (school_id, exam_id, subject_id, max_marks, pass_mark, weight_percent, is_optional) SELECT $1, e.id, s.id, $4, $5, $6, $7 FROM exams e JOIN subjects s ON s.id = $3 AND s.school_id = $1 AND s.deleted_at IS NULL WHERE e.id = $2 AND e.school_id = $1 AND e.deleted_at IS NULL RETURNING id`, [req.user.schoolId, req.params.examId, subjectId, Number(maxMarks), passMark || null, Number(weightPercent), Boolean(isOptional)]);
        if (!result.rows.length) return res.status(400).json({ success: false, message: "Choose a valid examination and subject." });
        return res.status(201).json({ success: true, message: "Subject added to examination." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That subject is already in this examination." });
        return res.status(500).json({ success: false, message: "Unable to add examination subject." });
    }
}

async function updateExaminationStatus(req, res) {
    const { status } = req.body;
    if (!['draft', 'scheduled', 'active', 'locked', 'published', 'archived'].includes(status)) return res.status(400).json({ success: false, message: "Choose a valid examination status." });
    try {
        const result = await pool.query(`UPDATE exams SET status = $3, results_locked = CASE WHEN $3 IN ('locked', 'published', 'archived') THEN TRUE ELSE results_locked END, locked_at = CASE WHEN $3 IN ('locked', 'published', 'archived') THEN COALESCE(locked_at, NOW()) ELSE locked_at END, published_at = CASE WHEN $3 = 'published' THEN COALESCE(published_at, NOW()) ELSE published_at END, updated_at = NOW() WHERE id = $1 AND school_id = $2 AND deleted_at IS NULL RETURNING id`, [req.params.examId, req.user.schoolId, status]);
        if (!result.rows.length) return res.status(404).json({ success: false, message: "Examination not found." });
        return res.json({ success: true, message: "Examination status updated." });
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to update examination status." }); }
}

module.exports = { getExaminationSetupOptions, listExaminations, createTerm, createExamType, createExamination, getExamination, addExamSubject, updateExaminationStatus };