const pool = require("../../config/database");

async function listResults(req, res) {
    try {
        const result = await pool.query(`
            SELECT srs.id, srs.student_id, srs.total_marks, srs.total_possible_marks,
                   srs.average_percentage, srs.overall_grade_letter, srs.class_position,
                   srs.result_status, srs.is_published, srs.is_locked,
                   CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name,
                   sa.admission_number AS student_number, ay.year_label AS academic_year,
                   at.term_name, cg.class_name
            FROM student_result_summaries srs
            JOIN students s ON s.id = srs.student_id
            LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
            JOIN academic_years ay ON ay.id = srs.academic_year_id
            JOIN academic_terms at ON at.id = srs.academic_term_id
            JOIN class_groups cg ON cg.id = srs.class_group_id
            WHERE srs.school_id = $1 AND srs.deleted_at IS NULL
            ORDER BY ay.start_date DESC, at.start_date, cg.class_name, s.last_name, s.first_name`,
            [req.user.schoolId]
        );
        return res.json({ success: true, data: { results: result.rows } });
    } catch (error) {
        console.error("List admin results error:", error);
        return res.status(500).json({ success: false, message: "Unable to load results." });
    }
}

async function calculateResults(req, res) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const examResult = await client.query(`SELECT id, academic_year_id, academic_term_id, class_group_id, status FROM exams WHERE id = $1 AND school_id = $2 AND deleted_at IS NULL FOR UPDATE`, [req.params.examId, req.user.schoolId]);
        if (!examResult.rows[0]) {
            await client.query("ROLLBACK");
            return res.status(404).json({ success: false, message: "Examination not found." });
        }
        const exam = examResult.rows[0];
        if (exam.status !== "locked") {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "Close the examination before calculating results." });
        }

        let scale = (await client.query(`SELECT id FROM grading_scales WHERE school_id = $1 AND is_default = TRUE AND is_active = TRUE AND deleted_at IS NULL LIMIT 1`, [req.user.schoolId])).rows[0];
        if (!scale) {
            scale = (await client.query(`INSERT INTO grading_scales (school_id, scale_code, scale_name, is_default) VALUES ($1, 'DEFAULT', 'Default grading scale', TRUE) RETURNING id`, [req.user.schoolId])).rows[0];
            await client.query(`INSERT INTO grade_boundaries (grading_scale_id, grade_letter, grade_point, min_score, max_score, descriptor, sort_order) VALUES ($1, 'A', 1, 80, 100, 'Excellent', 1), ($1, 'B', 2, 70, 79.99, 'Very good', 2), ($1, 'C', 3, 60, 69.99, 'Good', 3), ($1, 'D', 4, 50, 59.99, 'Pass', 4), ($1, 'F', 5, 0, 49.99, 'Fail', 5)`, [scale.id]);
        }
        const boundaries = (await client.query(`SELECT grade_letter, grade_point, min_score, max_score FROM grade_boundaries WHERE grading_scale_id = $1 ORDER BY min_score DESC`, [scale.id])).rows;
        const subjects = (await client.query(`SELECT es.id, es.subject_id, es.max_marks, s.subject_name FROM exam_subjects es JOIN subjects s ON s.id = es.subject_id WHERE es.exam_id = $1 AND es.deleted_at IS NULL ORDER BY s.subject_name`, [exam.id])).rows;
        const students = (await client.query(`SELECT DISTINCT st.id, st.first_name, st.middle_name, st.last_name FROM student_class_history sch JOIN students st ON st.id = sch.student_id AND st.deleted_at IS NULL WHERE sch.class_group_id = $1 AND sch.academic_year_id = $2 AND sch.school_id = $3 AND sch.deleted_at IS NULL AND sch.end_date IS NULL`, [exam.class_group_id, exam.academic_year_id, req.user.schoolId])).rows;
        if (!subjects.length || !students.length) {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "The examination needs subjects and enrolled students before calculation." });
        }
        const incomplete = (await client.query(`SELECT COUNT(*)::INTEGER AS count FROM exam_subjects es WHERE es.exam_id = $1 AND es.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM mark_entry_submissions mes WHERE mes.exam_subject_id = es.id AND mes.status IN ('submitted', 'approved'))`, [exam.id])).rows[0].count;
        if (incomplete > 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "All examination subjects must be submitted by their teachers before calculation." });
        }

        for (const student of students) {
            const marks = [];
            for (const subject of subjects) {
                const mark = (await client.query(`SELECT sm.raw_score, sm.is_absent, sm.remark FROM student_marks sm JOIN mark_entry_submissions mes ON mes.exam_subject_id = sm.exam_subject_id AND mes.status IN ('submitted', 'approved') WHERE sm.exam_subject_id = $1 AND sm.student_id = $2 AND sm.deleted_at IS NULL LIMIT 1`, [subject.id, student.id])).rows[0];
                const score = mark?.is_absent ? 0 : Number(mark?.raw_score || 0);
                const percentage = subject.max_marks ? (score / Number(subject.max_marks)) * 100 : 0;
                const grade = boundaries.find((item) => percentage >= Number(item.min_score) && percentage <= Number(item.max_score));
                marks.push({ subject, mark, score, percentage, grade });
            }
            const totalMarks = marks.reduce((sum, item) => sum + item.score, 0);
            const totalPossible = subjects.reduce((sum, item) => sum + Number(item.max_marks), 0);
            const average = totalPossible ? (totalMarks / totalPossible) * 100 : 0;
            const overallGrade = boundaries.find((item) => average >= Number(item.min_score) && average <= Number(item.max_score));
            const summary = (await client.query(`INSERT INTO student_result_summaries (school_id, academic_year_id, academic_term_id, class_group_id, student_id, grading_scale_id, total_marks, total_possible_marks, average_percentage, overall_grade_letter, overall_grade_point, result_status, generated_by_user_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'calculated',$12) ON CONFLICT (student_id, academic_year_id, academic_term_id, class_group_id) DO UPDATE SET total_marks = EXCLUDED.total_marks, total_possible_marks = EXCLUDED.total_possible_marks, average_percentage = EXCLUDED.average_percentage, overall_grade_letter = EXCLUDED.overall_grade_letter, overall_grade_point = EXCLUDED.overall_grade_point, result_status = 'calculated', is_published = FALSE, is_locked = FALSE, updated_at = NOW() RETURNING id`, [req.user.schoolId, exam.academic_year_id, exam.academic_term_id, exam.class_group_id, student.id, scale.id, totalMarks, totalPossible, average, overallGrade?.grade_letter || null, overallGrade?.grade_point || null, req.user.id])).rows[0];
            await client.query(`DELETE FROM student_result_subjects WHERE result_summary_id = $1`, [summary.id]);
            for (const item of marks) await client.query(`INSERT INTO student_result_subjects (result_summary_id, subject_id, exam_marks, total_possible_marks, percentage_score, grade_letter, grade_point, teacher_comment) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [summary.id, item.subject.subject_id, item.score, item.subject.max_marks, item.percentage, item.grade?.grade_letter || null, item.grade?.grade_point || null, item.mark?.remark || null]);
        }
        await client.query(`WITH ranked AS (SELECT id, RANK() OVER (ORDER BY average_percentage DESC) AS position FROM student_result_summaries WHERE class_group_id = $1 AND academic_year_id = $2 AND academic_term_id = $3 AND school_id = $4 AND deleted_at IS NULL) UPDATE student_result_summaries s SET class_position = ranked.position FROM ranked WHERE s.id = ranked.id`, [exam.class_group_id, exam.academic_year_id, exam.academic_term_id, req.user.schoolId]);
        await client.query("COMMIT");
        return res.status(201).json({ success: true, message: "Results calculated successfully." });
    } catch (error) { await client.query("ROLLBACK"); console.error("Calculate results error:", error); return res.status(500).json({ success: false, message: "Unable to calculate results." }); } finally { client.release(); }
}

async function getResultDetails(req, res) {
    try {
        const summary = (await pool.query(`SELECT srs.*, CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name, sa.admission_number AS student_number, cg.class_name, ay.year_label AS academic_year, at.term_name FROM student_result_summaries srs JOIN students s ON s.id = srs.student_id LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL JOIN class_groups cg ON cg.id = srs.class_group_id JOIN academic_years ay ON ay.id = srs.academic_year_id JOIN academic_terms at ON at.id = srs.academic_term_id WHERE srs.id = $1 AND srs.school_id = $2 AND srs.deleted_at IS NULL`, [req.params.resultId, req.user.schoolId])).rows[0];
        if (!summary) return res.status(404).json({ success: false, message: "Result not found." });
        const subjects = await pool.query(`SELECT srsu.*, s.subject_name, s.subject_code FROM student_result_subjects srsu JOIN subjects s ON s.id = srsu.subject_id WHERE srsu.result_summary_id = $1 ORDER BY s.subject_name`, [summary.id]);
        return res.json({ success: true, data: { summary, subjects: subjects.rows } });
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to load result details." }); }
}

async function setResultStatus(req, res) {
    const { status } = req.body;
    if (!['reviewed', 'approved'].includes(status)) return res.status(400).json({ success: false, message: "Choose reviewed or approved." });
    try {
        const result = await pool.query(`UPDATE student_result_summaries SET result_status = $3, reviewed_at = CASE WHEN $3 IN ('reviewed','approved') THEN NOW() ELSE reviewed_at END, reviewed_by_user_id = CASE WHEN $3 IN ('reviewed','approved') THEN $2 ELSE reviewed_by_user_id END, approved_at = CASE WHEN $3 = 'approved' THEN NOW() ELSE approved_at END, approved_by_user_id = CASE WHEN $3 = 'approved' THEN $2 ELSE approved_by_user_id END, is_locked = CASE WHEN $3 = 'approved' THEN TRUE ELSE is_locked END, updated_at = NOW() WHERE id = $1 AND school_id = $4 AND deleted_at IS NULL RETURNING id`, [req.params.resultId, req.user.id, status, req.user.schoolId]);
        if (!result.rows.length) return res.status(404).json({ success: false, message: "Result not found." });
        return res.json({ success: true, message: `Result marked ${status}.` });
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to update result status." }); }
}

async function printResults(req, res) {
    try {
        const results = (await pool.query(`SELECT srs.id, CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name, sa.admission_number AS student_number, srs.total_marks, srs.total_possible_marks, srs.average_percentage, srs.overall_grade_letter, srs.class_position, cg.class_name, ay.year_label AS academic_year, at.term_name FROM student_result_summaries srs JOIN students s ON s.id = srs.student_id LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL JOIN class_groups cg ON cg.id = srs.class_group_id JOIN academic_years ay ON ay.id = srs.academic_year_id JOIN academic_terms at ON at.id = srs.academic_term_id WHERE srs.school_id = $1 AND srs.result_status IN ('approved', 'released') AND srs.deleted_at IS NULL ORDER BY cg.class_name, s.last_name, s.first_name`, [req.user.schoolId])).rows;
        const papers = results.map((item) => `<article class="result-paper"><h1>Student Result</h1><h2>${item.student_name}</h2><p>${item.student_number || ''} · ${item.class_name} · ${item.academic_year} · ${item.term_name}</p><hr><p>Total: ${item.total_marks}/${item.total_possible_marks}</p><p>Average: ${Number(item.average_percentage).toFixed(2)}% · Grade: ${item.overall_grade_letter || '-'} · Position: ${item.class_position || '-'}</p></article>`).join('');
        return res.type('html').send(`<!doctype html><html><head><title>Results</title><style>body{font-family:Arial}.result-paper{page-break-after:always;padding:40px}h1{text-align:center}</style></head><body>${papers || '<p>No approved results to print.</p>'}</body></html>`);
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to prepare results for printing." }); }
}

module.exports = { listResults, calculateResults, getResultDetails, setResultStatus, printResults };
