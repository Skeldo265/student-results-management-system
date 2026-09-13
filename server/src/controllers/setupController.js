const pool = require("../../config/database");
const bcrypt = require("bcrypt");

function requiredText(value) {
    return typeof value === "string" && value.trim();
}

async function getSubjects(req, res) {
    try {
        const result = await pool.query(
            `SELECT id, subject_code, subject_name, short_name, is_core, is_active
             FROM subjects
             WHERE school_id = $1 AND deleted_at IS NULL
             ORDER BY subject_name`,
            [req.user.schoolId]
        );
        return res.json({ success: true, data: { items: result.rows } });
    } catch (error) {
        console.error("Get subjects error:", error);
        return res.status(500).json({ success: false, message: "Unable to load subjects." });
    }
}

async function createSubject(req, res) {
    const { subjectCode, subjectName, shortName, isCore = true } = req.body;
    if (!requiredText(subjectCode) || !requiredText(subjectName)) {
        return res.status(400).json({ success: false, message: "Subject code and subject name are required." });
    }

    try {
        const result = await pool.query(
            `INSERT INTO subjects (school_id, subject_code, subject_name, short_name, is_core)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, subject_code, subject_name, short_name, is_core, is_active`,
            [req.user.schoolId, subjectCode.trim().toUpperCase(), subjectName.trim(), shortName?.trim() || null, Boolean(isCore)]
        );
        return res.status(201).json({ success: true, data: result.rows[0], message: "Subject created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That subject code already exists." });
        console.error("Create subject error:", error);
        return res.status(500).json({ success: false, message: "Unable to create subject." });
    }
}

async function getTeachers(req, res) {
    try {
        const result = await pool.query(
            `SELECT id, employee_number, first_name, middle_name, last_name, email, phone_number,
                    qualification, employment_status,
                    COALESCE((
                        SELECT json_agg(json_build_object(
                            'subjectName', s.subject_name,
                            'className', cg.class_name,
                            'academicYear', ay.year_label
                        ) ORDER BY ay.start_date DESC, cg.class_name, s.subject_name)
                        FROM teacher_subject_assignments tsa
                        JOIN subjects s ON s.id = tsa.subject_id
                            AND s.school_id = tsa.school_id
                            AND s.deleted_at IS NULL
                        JOIN class_groups cg ON cg.id = tsa.class_group_id
                            AND cg.school_id = tsa.school_id
                            AND cg.deleted_at IS NULL
                        JOIN academic_years ay ON ay.id = tsa.academic_year_id
                            AND ay.school_id = tsa.school_id
                            AND ay.deleted_at IS NULL
                        WHERE tsa.teacher_id = teachers.id
                          AND tsa.school_id = $1
                          AND tsa.deleted_at IS NULL
                    ), '[]'::json) AS assignments
             FROM teachers
             WHERE school_id = $1 AND deleted_at IS NULL
             ORDER BY last_name, first_name`,
            [req.user.schoolId]
        );
        return res.json({ success: true, data: { items: result.rows } });
    } catch (error) {
        console.error("Get teachers error:", error);
        return res.status(500).json({ success: false, message: "Unable to load teachers." });
    }
}

async function createTeacher(req, res) {
    const { employeeNumber, firstName, middleName, lastName, email, password, phoneNumber, qualification } = req.body;
    if (!requiredText(employeeNumber) || !requiredText(firstName) || !requiredText(lastName) || !requiredText(email) || !requiredText(password)) {
        return res.status(400).json({ success: false, message: "Employee number, first name, last name, email, and password are required." });
    }
    if (password.trim().length < 8) {
        return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const roleResult = await client.query(
            "SELECT id FROM roles WHERE role_code = 'teacher' AND is_active = TRUE AND deleted_at IS NULL LIMIT 1"
        );
        if (!roleResult.rows[0]) throw new Error("Teacher role is not configured.");

        const normalizedEmail = email.trim().toLowerCase();
        const usernameBase = normalizedEmail.split("@")[0].replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || `teacher${Date.now()}`;
        const username = `${usernameBase}.${Date.now().toString().slice(-6)}`;
        const passwordHash = await bcrypt.hash(password.trim(), 12);
        const user = (await client.query(
            `INSERT INTO users (school_id, email, username, phone_number, password_hash, account_status, must_change_password, created_by_user_id)
             VALUES ($1, $2, $3, $4, $5, 'active', TRUE, $6)
             RETURNING id`,
            [req.user.schoolId, normalizedEmail, username, phoneNumber?.trim() || null, passwordHash, req.user.id]
        )).rows[0];

        const result = await client.query(
            `INSERT INTO teachers
                (school_id, user_id, employee_number, first_name, middle_name, last_name, email, phone_number, qualification, created_by_user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING id, employee_number, first_name, middle_name, last_name, email, phone_number, qualification, employment_status`,
            [req.user.schoolId, user.id, employeeNumber.trim(), firstName.trim(), middleName?.trim() || null, lastName.trim(), normalizedEmail, phoneNumber?.trim() || null, qualification?.trim() || null, req.user.id]
        );
        await client.query("INSERT INTO user_roles (user_id, role_id, school_id, assigned_by_user_id) VALUES ($1, $2, $3, $4)", [user.id, roleResult.rows[0].id, req.user.schoolId, req.user.id]);
        await client.query("COMMIT");
        return res.status(201).json({ success: true, data: result.rows[0], message: "Teacher created successfully." });
    } catch (error) {
        await client.query("ROLLBACK");
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That employee number or email already exists." });
        console.error("Create teacher error:", error);
        return res.status(500).json({ success: false, message: "Unable to create teacher." });
    } finally {
        client.release();
    }
}

async function getAssignmentOptions(req, res) {
    try {
        const [teachers, subjects, classes, academicYears] = await Promise.all([
            pool.query(`SELECT id, employee_number, first_name, last_name FROM teachers WHERE school_id = $1 AND deleted_at IS NULL ORDER BY last_name, first_name`, [req.user.schoolId]),
            pool.query(`SELECT id, subject_code, subject_name FROM subjects WHERE school_id = $1 AND deleted_at IS NULL AND is_active = TRUE ORDER BY subject_name`, [req.user.schoolId]),
            pool.query(`SELECT id, class_name, academic_year_id, academic_year FROM (SELECT cg.id, cg.class_name, cg.academic_year_id, ay.year_label AS academic_year FROM class_groups cg JOIN academic_years ay ON ay.id = cg.academic_year_id WHERE cg.school_id = $1 AND cg.deleted_at IS NULL AND cg.is_active = TRUE) available_classes ORDER BY academic_year DESC, class_name`, [req.user.schoolId]),
            pool.query(`SELECT id, year_label FROM academic_years WHERE school_id = $1 AND deleted_at IS NULL ORDER BY start_date DESC`, [req.user.schoolId]),
        ]);
        return res.json({ success: true, data: { teachers: teachers.rows, subjects: subjects.rows, classes: classes.rows, academicYears: academicYears.rows } });
    } catch (error) {
        console.error("Get assignment options error:", error);
        return res.status(500).json({ success: false, message: "Unable to load assignment options." });
    }
}

async function createTeacherSubjectAssignment(req, res) {
    const { teacherId, subjectId, classGroupId, academicYearId } = req.body;
    if (!teacherId || !subjectId || !classGroupId || !academicYearId) {
        return res.status(400).json({ success: false, message: "Teacher, subject, class, and academic year are required." });
    }
    try {
        const result = await pool.query(
            `INSERT INTO teacher_subject_assignments
                (school_id, teacher_id, subject_id, class_group_id, academic_year_id, assigned_by_user_id)
             SELECT $1, t.id, s.id, cg.id, ay.id, $6
             FROM teachers t
             JOIN subjects s ON s.id = $3 AND s.school_id = $1 AND s.deleted_at IS NULL
             JOIN class_groups cg ON cg.id = $4 AND cg.school_id = $1 AND cg.deleted_at IS NULL
             JOIN academic_years ay ON ay.id = $5 AND ay.school_id = $1 AND ay.deleted_at IS NULL
             WHERE t.id = $2 AND t.school_id = $1 AND t.deleted_at IS NULL
             RETURNING id`,
            [req.user.schoolId, teacherId, subjectId, classGroupId, academicYearId, req.user.id]
        );
        if (!result.rows.length) return res.status(400).json({ success: false, message: "Choose valid records from this school." });
        return res.status(201).json({ success: true, message: "Teacher assignment created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "This teacher is already assigned to that subject and class for the year." });
        console.error("Create teacher assignment error:", error);
        return res.status(500).json({ success: false, message: "Unable to create teacher assignment." });
    }
}

module.exports = { getSubjects, createSubject, getTeachers, createTeacher, getAssignmentOptions, createTeacherSubjectAssignment };