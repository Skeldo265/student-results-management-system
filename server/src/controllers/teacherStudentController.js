const pool = require("../../config/database");
const { createStudent } = require("./adminStudentController");

async function getTeacherId(user) {
    return (await pool.query(`SELECT id FROM teachers WHERE user_id = $1 AND school_id = $2 AND deleted_at IS NULL LIMIT 1`, [user.id, user.schoolId])).rows[0]?.id;
}

async function canTeacherAddStudents(user) {
    const teacherId = await getTeacherId(user);
    if (!teacherId) return false;
    const result = await pool.query(`SELECT COALESCE(p.allow_all_teachers, FALSE) AS allow_all, EXISTS (SELECT 1 FROM school_teacher_student_permission_grants g WHERE g.school_id = $1 AND g.teacher_id = $2) AS granted FROM (SELECT $1::uuid AS school_id) scope LEFT JOIN school_teacher_student_permissions p ON p.school_id = scope.school_id`, [user.schoolId, teacherId]);
    return Boolean(result.rows[0]?.allow_all || result.rows[0]?.granted);
}

async function getTeacherStudentSetup(req, res) {
    try {
        const allowed = await canTeacherAddStudents(req.user);
        if (!allowed) return res.status(403).json({ success: false, message: "Your administrator has not allowed you to add students." });
        const [years, classes] = await Promise.all([
            pool.query(`SELECT id, year_label FROM academic_years WHERE school_id = $1 AND deleted_at IS NULL ORDER BY start_date DESC`, [req.user.schoolId]),
            pool.query(`SELECT cg.id, cg.class_name, cg.academic_year_id, ay.year_label AS academic_year FROM class_groups cg JOIN academic_years ay ON ay.id = cg.academic_year_id WHERE cg.school_id = $1 AND cg.is_active = TRUE AND cg.deleted_at IS NULL ORDER BY ay.start_date DESC, cg.class_name`, [req.user.schoolId]),
        ]);
        return res.json({ success: true, data: { academicYears: years.rows, classes: classes.rows } });
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to load student entry options." }); }
}

async function createTeacherStudent(req, res) {
    try {
        if (!await canTeacherAddStudents(req.user)) return res.status(403).json({ success: false, message: "Your administrator has not allowed you to add students." });
        return createStudent(req, res);
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to create student." }); }
}

module.exports = { getTeacherStudentSetup, createTeacherStudent };