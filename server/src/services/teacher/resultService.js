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

const statusRank = { calculated: 1, reviewed: 2, approved: 3, released: 4 };

function displayStatus(status) {
    return status === "calculated" ? "Pending" : status === "reviewed" ? "Under Review" : status.charAt(0).toUpperCase() + status.slice(1);
}

async function getAssignedResults(user) {
    const result = await pool.query(
        `SELECT e.id AS exam_id, e.exam_name, e.exam_code, e.status AS exam_status,
                ay.id AS academic_year_id, ay.year_label AS academic_year, at.term_name,
                cg.id AS class_id, cg.class_name, es.id AS result_id,
                s.id AS subject_id, s.subject_code, s.subject_name,
                COUNT(DISTINCT srs.student_id)::INTEGER AS student_count,
                ROUND(AVG(srsu.percentage_score), 2) AS average_percentage,
                MIN(srsu.percentage_score) AS lowest_percentage,
                MAX(srsu.percentage_score) AS highest_percentage,
                COUNT(*) FILTER (WHERE srsu.percentage_score >= 50)::INTEGER AS passed_count,
                CASE MIN(CASE srs.result_status WHEN 'calculated' THEN 1 WHEN 'reviewed' THEN 2 WHEN 'approved' THEN 3 WHEN 'released' THEN 4 ELSE 0 END)
                    WHEN 4 THEN 'released' WHEN 3 THEN 'approved' WHEN 2 THEN 'reviewed' ELSE 'calculated'
                END AS result_status
         FROM exams e
         INNER JOIN exam_subjects es ON es.exam_id = e.id AND es.school_id = e.school_id AND es.deleted_at IS NULL
         ${assignmentJoin}
         INNER JOIN student_result_summaries srs
             ON srs.school_id = e.school_id
             AND srs.academic_year_id = e.academic_year_id
             AND srs.academic_term_id = e.academic_term_id
             AND srs.class_group_id = e.class_group_id
             AND srs.deleted_at IS NULL
         INNER JOIN student_result_subjects srsu
             ON srsu.result_summary_id = srs.id
             AND srsu.subject_id = es.subject_id
         INNER JOIN academic_years ay ON ay.id = e.academic_year_id
         INNER JOIN academic_terms at ON at.id = e.academic_term_id
         INNER JOIN class_groups cg ON cg.id = e.class_group_id
         INNER JOIN subjects s ON s.id = es.subject_id
         WHERE e.school_id = $2 AND e.deleted_at IS NULL
         GROUP BY e.id, e.exam_name, e.exam_code, e.status, ay.id, ay.year_label, at.term_name,
                  cg.id, cg.class_name, es.id, s.id, s.subject_code, s.subject_name
         ORDER BY ay.year_label DESC, at.term_name, e.exam_date DESC NULLS LAST, cg.class_name, s.subject_name`,
        [user.id, user.schoolId]
    );

    return result.rows.map((row) => ({
        id: row.result_id,
        examination: { id: row.exam_id, name: row.exam_name, code: row.exam_code, status: row.exam_status },
        academicYear: row.academic_year,
        academicYearId: row.academic_year_id,
        term: row.term_name,
        class: { id: row.class_id, name: row.class_name },
        subject: { id: row.subject_id, code: row.subject_code, name: row.subject_name },
        status: displayStatus(row.result_status),
        resultStatus: row.result_status,
        studentCount: row.student_count,
        average: Number(row.average_percentage || 0),
        lowest: Number(row.lowest_percentage || 0),
        highest: Number(row.highest_percentage || 0),
        passRate: row.student_count ? Number(((Number(row.passed_count) / Number(row.student_count)) * 100).toFixed(2)) : 0,
    }));
}

async function getAssignedResultDetails(user, resultId) {
    const result = await pool.query(
        `SELECT e.id AS exam_id, e.exam_name, e.exam_code, e.status AS exam_status,
                ay.id AS academic_year_id, ay.year_label AS academic_year, at.term_name,
                cg.id AS class_id, cg.class_name, es.id AS result_id, es.subject_id,
                s.subject_code, s.subject_name, srs.result_status,
                st.id AS student_id, CONCAT_WS(' ', st.first_name, st.middle_name, st.last_name) AS student_name,
                sa.admission_number AS student_number, srsu.exam_marks, srsu.total_possible_marks,
                srsu.percentage_score, srsu.grade_letter, srsu.teacher_comment
         FROM exams e
         INNER JOIN exam_subjects es ON es.exam_id = e.id AND es.school_id = e.school_id AND es.deleted_at IS NULL
         ${assignmentJoin}
         INNER JOIN student_result_summaries srs
             ON srs.school_id = e.school_id AND srs.academic_year_id = e.academic_year_id
             AND srs.academic_term_id = e.academic_term_id AND srs.class_group_id = e.class_group_id
             AND srs.deleted_at IS NULL
         INNER JOIN student_result_subjects srsu ON srsu.result_summary_id = srs.id AND srsu.subject_id = es.subject_id
         INNER JOIN students st ON st.id = srs.student_id AND st.deleted_at IS NULL
         LEFT JOIN student_admissions sa ON sa.student_id = st.id AND sa.deleted_at IS NULL
         INNER JOIN academic_years ay ON ay.id = e.academic_year_id
         INNER JOIN academic_terms at ON at.id = e.academic_term_id
         INNER JOIN class_groups cg ON cg.id = e.class_group_id
         INNER JOIN subjects s ON s.id = es.subject_id
         WHERE e.school_id = $2 AND e.deleted_at IS NULL AND es.id = $3
         ORDER BY st.last_name, st.first_name`,
        [user.id, user.schoolId, resultId]
    );
    if (!result.rows.length) return null;

    const first = result.rows[0];
    const statuses = result.rows.map((row) => row.result_status);
    const resultStatus = statuses.reduce((current, status) => statusRank[status] < statusRank[current] ? status : current, "released");
    const marks = result.rows.map((row) => ({
        id: row.student_id,
        name: row.student_name,
        studentNumber: row.student_number,
        mark: Number(row.exam_marks),
        totalPossibleMarks: Number(row.total_possible_marks),
        percentage: Number(row.percentage_score),
        grade: row.grade_letter,
        comment: row.teacher_comment || "",
    }));
    const percentages = marks.map((item) => item.percentage);

    return {
        id: first.result_id,
        examination: { id: first.exam_id, name: first.exam_name, code: first.exam_code, status: first.exam_status },
        academicYear: first.academic_year,
        term: first.term_name,
        class: { id: first.class_id, name: first.class_name },
        subject: { id: first.subject_id, code: first.subject_code, name: first.subject_name },
        status: displayStatus(resultStatus),
        resultStatus,
        students: marks,
        statistics: {
            students: marks.length,
            highest: percentages.length ? Math.max(...percentages) : 0,
            lowest: percentages.length ? Math.min(...percentages) : 0,
            average: percentages.length ? Number((percentages.reduce((sum, value) => sum + value, 0) / percentages.length).toFixed(2)) : 0,
            passRate: percentages.length ? Number(((percentages.filter((value) => value >= 50).length / percentages.length) * 100).toFixed(2)) : 0,
        },
    };
}

module.exports = { getAssignedResults, getAssignedResultDetails };
