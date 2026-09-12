const pool = require("../../config/database");

function text(value) {
    return typeof value === "string" ? value.trim() : "";
}

async function getStudentSetupOptions(req, res) {
    try {
        const [years, forms, streams, classes] = await Promise.all([
            pool.query(`SELECT id, year_label FROM academic_years WHERE school_id = $1 AND deleted_at IS NULL ORDER BY start_date DESC`, [req.user.schoolId]),
            pool.query(`SELECT id, form_name FROM form_levels WHERE school_id = $1 AND deleted_at IS NULL AND is_active = TRUE ORDER BY sort_order, form_name`, [req.user.schoolId]),
            pool.query(`SELECT id, stream_name FROM streams WHERE school_id = $1 AND deleted_at IS NULL AND is_active = TRUE ORDER BY stream_name`, [req.user.schoolId]),
            pool.query(`SELECT cg.id, cg.class_name, cg.academic_year_id, cg.form_level_id, cg.stream_id, ay.year_label AS academic_year FROM class_groups cg JOIN academic_years ay ON ay.id = cg.academic_year_id WHERE cg.school_id = $1 AND cg.deleted_at IS NULL AND cg.is_active = TRUE ORDER BY ay.start_date DESC, cg.class_name`, [req.user.schoolId]),
        ]);
        return res.json({ success: true, data: { academicYears: years.rows, formLevels: forms.rows, streams: streams.rows, classes: classes.rows } });
    } catch (error) {
        console.error("Get student setup options error:", error);
        return res.status(500).json({ success: false, message: "Unable to load student setup options." });
    }
}

async function listStudents(req, res) {
    const search = text(req.query.search);
    const params = [req.user.schoolId];
    const filters = ["s.school_id = $1", "s.deleted_at IS NULL"];
    if (search) {
        params.push(`%${search}%`);
        filters.push(`(s.first_name ILIKE $${params.length} OR s.last_name ILIKE $${params.length} OR sa.admission_number::TEXT ILIKE $${params.length})`);
    }
    try {
        const result = await pool.query(
            `SELECT s.id, s.first_name, s.middle_name, s.last_name, s.gender, s.date_of_birth,
                    s.enrollment_status, sa.admission_number AS student_id, sa.admission_date,
                    cg.id AS class_group_id, cg.class_name, ay.year_label AS academic_year
             FROM students s
             LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
             LEFT JOIN student_class_history sch ON sch.student_id = s.id AND sch.school_id = s.school_id AND sch.end_date IS NULL AND sch.deleted_at IS NULL
             LEFT JOIN class_groups cg ON cg.id = sch.class_group_id AND cg.deleted_at IS NULL
             LEFT JOIN academic_years ay ON ay.id = sch.academic_year_id AND ay.deleted_at IS NULL
             WHERE ${filters.join(" AND ")}
             ORDER BY s.last_name, s.first_name`,
            params
        );
        return res.json({ success: true, data: { students: result.rows } });
    } catch (error) {
        console.error("List admin students error:", error);
        return res.status(500).json({ success: false, message: "Unable to load students." });
    }
}

async function getStudent(req, res) {
    try {
        const student = await pool.query(
            `SELECT s.*, sa.admission_number AS student_id, sa.admission_date
             FROM students s LEFT JOIN student_admissions sa ON sa.student_id = s.id AND sa.deleted_at IS NULL
             WHERE s.id = $1 AND s.school_id = $2 AND s.deleted_at IS NULL`,
            [req.params.studentId, req.user.schoolId]
        );
        if (!student.rows[0]) return res.status(404).json({ success: false, message: "Student not found." });
        const [history, guardians] = await Promise.all([
            pool.query(`SELECT sch.id, sch.start_date, sch.end_date, ay.year_label AS academic_year, cg.class_name, fl.form_name, st.stream_name FROM student_class_history sch JOIN academic_years ay ON ay.id = sch.academic_year_id JOIN class_groups cg ON cg.id = sch.class_group_id JOIN form_levels fl ON fl.id = cg.form_level_id LEFT JOIN streams st ON st.id = cg.stream_id WHERE sch.student_id = $1 AND sch.school_id = $2 AND sch.deleted_at IS NULL ORDER BY sch.start_date DESC`, [req.params.studentId, req.user.schoolId]),
            pool.query(`SELECT g.id, g.first_name, g.last_name, g.primary_phone, g.whatsapp_phone, g.email, sg.relationship_type, sg.is_primary_contact, np.preferred_channel FROM student_guardians sg JOIN guardians g ON g.id = sg.guardian_id LEFT JOIN guardian_notification_preferences np ON np.guardian_id = g.id WHERE sg.student_id = $1 AND sg.school_id = $2 ORDER BY sg.is_primary_contact DESC, g.last_name`, [req.params.studentId, req.user.schoolId]),
        ]);
        return res.json({ success: true, data: { student: student.rows[0], history: history.rows, guardians: guardians.rows } });
    } catch (error) {
        console.error("Get admin student error:", error);
        return res.status(500).json({ success: false, message: "Unable to load student details." });
    }
}

async function createStudent(req, res) {
    const { firstName, middleName, lastName, dateOfBirth, gender, studentId, admissionDate, enrollmentStatus = "active", academicYearId, classGroupId, enrollmentDate, guardian, guardians = guardian ? [guardian] : [] } = req.body;
    if (![firstName, lastName, dateOfBirth, gender, studentId, admissionDate, academicYearId, classGroupId, enrollmentDate].every((value) => text(value))) {
        return res.status(400).json({ success: false, message: "Student, admission, and enrollment fields are required." });
    }
    if (!['male', 'female', 'other', 'unspecified'].includes(gender)) return res.status(400).json({ success: false, message: "Choose a valid gender." });

    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const student = await client.query(
            `INSERT INTO students (school_id, first_name, middle_name, last_name, gender, date_of_birth, enrollment_status, admission_date, created_by_user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
            [req.user.schoolId, text(firstName), text(middleName) || null, text(lastName), gender, dateOfBirth, enrollmentStatus, admissionDate, req.user.id]
        );
        const studentRecordId = student.rows[0].id;
        await client.query(
            `INSERT INTO student_admissions (school_id, student_id, admission_number, admission_date, admitted_by_user_id)
             VALUES ($1, $2, $3, $4, $5)`,
            [req.user.schoolId, studentRecordId, text(studentId), admissionDate, req.user.id]
        );
        const validClass = await client.query(`SELECT id FROM class_groups WHERE id = $1 AND school_id = $2 AND academic_year_id = $3 AND deleted_at IS NULL`, [classGroupId, req.user.schoolId, academicYearId]);
        if (!validClass.rows[0]) throw Object.assign(new Error("Choose a class belonging to the selected academic year."), { statusCode: 400 });
        await client.query(`INSERT INTO student_class_history (school_id, student_id, class_group_id, academic_year_id, start_date, movement_type) VALUES ($1, $2, $3, $4, $5, 'enrolled')`, [req.user.schoolId, studentRecordId, classGroupId, academicYearId, enrollmentDate]);

        const validGuardians = Array.isArray(guardians) ? guardians.filter((item) => item?.firstName && item?.lastName && item?.relationshipType) : [];
        for (const [index, item] of validGuardians.entries()) {
            const guardianResult = await client.query(`INSERT INTO guardians (school_id, first_name, last_name, primary_phone, whatsapp_phone, email, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`, [req.user.schoolId, text(item.firstName), text(item.lastName), text(item.phone) || null, text(item.whatsapp) || null, text(item.email) || null, req.user.id]);
            const guardianId = guardianResult.rows[0].id;
            await client.query(`INSERT INTO student_guardians (school_id, student_id, guardian_id, relationship_type, is_primary_contact, can_receive_results) VALUES ($1, $2, $3, $4, $5, $6)`, [req.user.schoolId, studentRecordId, guardianId, item.relationshipType, index === 0 || item.isPrimary === true, item.canReceiveResults !== false]);
            await client.query(`INSERT INTO guardian_notification_preferences (school_id, guardian_id, preferred_channel, secondary_channel) VALUES ($1, $2, $3, $4)`, [req.user.schoolId, guardianId, item.preferredChannel || "sms", item.secondaryChannel || null]);
        }
        await client.query("COMMIT");
        return res.status(201).json({ success: true, data: { id: studentRecordId }, message: "Student created successfully." });
    } catch (error) {
        await client.query("ROLLBACK");
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That student ID or admission number already exists." });
        if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
        if (error.code === "23514") return res.status(400).json({ success: false, message: "Check the student status, gender, date, or guardian relationship values." });
        console.error("Create admin student error:", error);
        return res.status(500).json({ success: false, message: "Unable to create student." });
    } finally {
        client.release();
    }
}

async function getTeacherStudentPermissions(req, res) {
    try {
        const [permission, teachers] = await Promise.all([
            pool.query(`SELECT allow_all_teachers FROM school_teacher_student_permissions WHERE school_id = $1`, [req.user.schoolId]),
            pool.query(`SELECT t.id, t.first_name, t.last_name, t.employee_number, EXISTS (SELECT 1 FROM school_teacher_student_permission_grants g WHERE g.school_id = t.school_id AND g.teacher_id = t.id) AS allowed FROM teachers t WHERE t.school_id = $1 AND t.deleted_at IS NULL ORDER BY t.last_name, t.first_name`, [req.user.schoolId]),
        ]);
        return res.json({ success: true, data: { allowAllTeachers: permission.rows[0]?.allow_all_teachers ?? false, teachers: teachers.rows } });
    } catch (error) { console.error("Get teacher student permissions error:", error); return res.status(500).json({ success: false, message: "Unable to load teacher permissions." }); }
}

async function updateTeacherStudentPermissions(req, res) {
    const allowAllTeachers = Boolean(req.body.allowAllTeachers);
    const teacherIds = Array.isArray(req.body.teacherIds) ? req.body.teacherIds.filter(Boolean) : [];
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        await client.query(`INSERT INTO school_teacher_student_permissions (school_id, allow_all_teachers, updated_by_user_id) VALUES ($1,$2,$3) ON CONFLICT (school_id) DO UPDATE SET allow_all_teachers = EXCLUDED.allow_all_teachers, updated_by_user_id = EXCLUDED.updated_by_user_id, updated_at = NOW()`, [req.user.schoolId, allowAllTeachers, req.user.id]);
        await client.query(`DELETE FROM school_teacher_student_permission_grants WHERE school_id = $1`, [req.user.schoolId]);
        if (!allowAllTeachers && teacherIds.length) await client.query(`INSERT INTO school_teacher_student_permission_grants (school_id, teacher_id, granted_by_user_id) SELECT $1, t.id, $3 FROM teachers t WHERE t.school_id = $1 AND t.id = ANY($2::uuid[]) AND t.deleted_at IS NULL`, [req.user.schoolId, teacherIds, req.user.id]);
        await client.query("COMMIT");
        return res.json({ success: true, message: allowAllTeachers ? "All teachers can now add students." : "Selected teacher permissions saved." });
    } catch (error) { await client.query("ROLLBACK"); console.error("Update teacher student permissions error:", error); return res.status(500).json({ success: false, message: "Unable to save teacher permissions." }); } finally { client.release(); }
}

module.exports = { getStudentSetupOptions, listStudents, getStudent, createStudent, getTeacherStudentPermissions, updateTeacherStudentPermissions };