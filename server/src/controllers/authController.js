const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../../config/database");
const { getSchoolId } = require("../../config/school");

async function login(req, res) {
    const { email, password } = req.body;

    try {
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email/username and password are required.",
            });
        }

        const userResult = await pool.query(
            `
            SELECT
                id,
                school_id,
                email,
                username,
                password_hash,
                must_change_password,
                account_status,
                failed_login_attempts,
                locked_until
            FROM users
            WHERE (email = $1 OR username = $1)
              AND deleted_at IS NULL
            LIMIT 1
            `,
            [email.trim()]
        );

        if (userResult.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email/username or password.",
            });
        }

        const user = userResult.rows[0];

        // Single-school system: resolve the configured school.
        const schoolId = await getSchoolId();

        if (user.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active.",
            });
        }

        if (
            user.locked_until &&
            new Date(user.locked_until).getTime() > Date.now()
        ) {
            return res.status(423).json({
                success: false,
                message:
                    "Your account is temporarily locked. Please try again later.",
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            const failedAttempts = user.failed_login_attempts + 1;

            await pool.query(
                `
                UPDATE users
                SET
                    failed_login_attempts = $1,
                    locked_until = CASE
                        WHEN $1 >= 5
                        THEN NOW() + INTERVAL '15 minutes'
                        ELSE locked_until
                    END
                WHERE id = $2
                `,
                [failedAttempts, user.id]
            );

            await pool.query(
                `
                INSERT INTO user_login_history (
                    user_id,
                    school_id,
                    ip_address,
                    user_agent,
                    login_success,
                    failure_reason
                )
                VALUES ($1, $2, $3, $4, FALSE, $5)
                `,
                [
                    user.id,
                    schoolId,
                    req.ip,
                    req.get("user-agent"),
                    "Invalid password",
                ]
            );

            return res.status(401).json({
                success: false,
                message: "Invalid email/username or password.",
            });
        }

        const roleResult = await pool.query(
            `
            SELECT
                r.role_code,
                r.role_name
            FROM user_roles ur
            INNER JOIN roles r
                ON r.id = ur.role_id
            WHERE ur.user_id = $1
              AND r.is_active = TRUE
              AND r.deleted_at IS NULL
            ORDER BY r.role_code
            LIMIT 1
            `,
            [user.id]
        );

        if (roleResult.rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "No active role is assigned to this account.",
            });
        }

        const role = roleResult.rows[0].role_code;

        await pool.query(
            `
            UPDATE users
            SET
                failed_login_attempts = 0,
                locked_until = NULL,
                last_login_at = NOW(),
                last_login_ip = $1,
                updated_at = NOW()
            WHERE id = $2
            `,
            [req.ip, user.id]
        );

        const sessionId = crypto.randomUUID();

        await pool.query(
            `
            INSERT INTO user_login_history (
                user_id,
                school_id,
                ip_address,
                user_agent,
                login_success,
                session_id
            )
            VALUES ($1, $2, $3, $4, TRUE, $5)
            `,
            [
                user.id,
                schoolId,
                req.ip,
                req.get("user-agent"),
                sessionId,
            ]
        );

        const token = jwt.sign(
            {
                sub: user.id,
                role,
                schoolId,
                sessionId,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                name: user.username || user.email,
                email: user.email,
                role,
                mustChangePassword: user.must_change_password,
            },
        });
    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "An unexpected error occurred during login.",
        });
    }
}

async function changePassword(req, res) {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, message: "Current and new passwords are required." });
    }
    if (String(newPassword).length < 8) {
        return res.status(400).json({ success: false, message: "New password must be at least 8 characters." });
    }

    try {
        const result = await pool.query("SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL LIMIT 1", [req.user.id]);
        const user = result.rows[0];
        if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
            return res.status(401).json({ success: false, message: "Current password is incorrect." });
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);
        await pool.query("UPDATE users SET password_hash = $1, must_change_password = FALSE, password_changed_at = NOW(), updated_at = NOW() WHERE id = $2", [passwordHash, req.user.id]);
        return res.json({ success: true, message: "Password changed successfully." });
    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({ success: false, message: "Unable to change password." });
    }
}

async function register(req, res) {
    const { fullName, email, role, password } = req.body;
    return res.status(403).json({
        success: false,
        message: "Public registration is disabled. An administrator must create staff accounts and school staff must register students.",
    });

    // Every account is registered directly into the single school this
    // backend serves, and gets its role-specific profile row created in
    // the same step — a user should never be left in a state where the
    // login succeeds but a dashboard can't find a matching profile.
    const client = await pool.connect();

    try {
        if (!fullName || !email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "All fields are required.",
            });
        }

        let schoolId;

        try {
            schoolId = await getSchoolId();
        } catch (schoolError) {
            console.error(
                "Registration school lookup error:",
                schoolError
            );

            return res.status(503).json({
                success: false,
                message: "The school has not been configured yet.",
            });
        }

        await client.query("BEGIN");

        const username = fullName
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ".");

        const existing = await client.query(
            "SELECT id, email, username FROM users WHERE email = $1 OR username = $2 LIMIT 1",
            [email, username]
        );

        if (existing.rows.length) {
            await client.query("ROLLBACK");

            const isEmailTaken = existing.rows[0].email === email;

            return res.status(409).json({
                success: false,
                message: isEmailTaken
                    ? "Email already exists."
                    : "An account with a similar name already exists. Please use a different name or contact an administrator.",
            });
        }

        const roleResult = await client.query(
            "SELECT id FROM roles WHERE role_code = $1 LIMIT 1",
            [role]
        );

        if (!roleResult.rows.length) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Invalid role.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const userResult = await client.query(
            `
            INSERT INTO users
                (
                    school_id,
                    email,
                    username,
                    password_hash,
                    account_status,
                    must_change_password
                )
            VALUES ($1, $2, $3, $4, 'active', FALSE)
            RETURNING id, email, username
            `,
            [schoolId, email, username, hashedPassword]
        );

        const userId = userResult.rows[0].id;

        await client.query(
            `
            INSERT INTO user_roles (
                user_id,
                role_id,
                school_id
            )
            VALUES ($1, $2, $3)
            `,
            [userId, roleResult.rows[0].id, schoolId]
        );

        // Create the role-specific profile row so every registered user
        // immediately has a working dashboard, with no separate
        // onboarding step required.
        if (role === "teacher") {
            const [firstName, ...rest] = fullName.trim().split(/\s+/);
            const lastName = rest.length ? rest.join(" ") : firstName;

            // Placeholder employee number — self-registration has no
            // input for a real one. Swap this for your school's actual
            // numbering scheme (or have an admin assign it later) once
            // you decide how that should work.
            const employeeNumber = `TCH-${Date.now()}`;

            await client.query(
                `
                INSERT INTO teachers (
                    school_id,
                    user_id,
                    employee_number,
                    first_name,
                    last_name,
                    email,
                    employment_status
                )
                VALUES ($1, $2, $3, $4, $5, $6, 'active')
                `,
                [
                    schoolId,
                    userId,
                    employeeNumber,
                    firstName,
                    lastName,
                    email,
                ]
            );
        }

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Registration error:", error);

        // Postgres unique_violation — most likely a duplicate email or
        // username slipping past the pre-check due to a race condition.
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message:
                    "An account with that email or a similar name already exists.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed.",
        });
    } finally {
        client.release();
    }
}

async function registerParent(req, res) {
    const { studentId, fullName, email, phone, password } = req.body;
    if (!studentId || !fullName || !email || !password || (!phone && !email)) {
        return res.status(400).json({ success: false, message: "Student ID, guardian name, email, and password are required." });
    }
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    const client = await pool.connect();
    try {
        const schoolId = await getSchoolId();
        await client.query("BEGIN");
        const guardianResult = await client.query(`
            SELECT g.id AS guardian_id, g.user_id
            FROM student_admissions sa
            JOIN students s ON s.id = sa.student_id AND s.school_id = sa.school_id AND s.deleted_at IS NULL
            JOIN student_guardians sg ON sg.student_id = s.id AND sg.school_id = sa.school_id AND sg.can_receive_general_notifications = TRUE
            JOIN guardians g ON g.id = sg.guardian_id AND g.school_id = sa.school_id AND g.is_active = TRUE AND g.deleted_at IS NULL
            WHERE sa.school_id = $1 AND sa.admission_number = $2
              AND (LOWER(TRIM(CONCAT_WS(' ', g.first_name, g.last_name))) = LOWER(TRIM($3))
                   OR LOWER(g.email::text) = LOWER(TRIM($4))
                   OR g.primary_phone = $5)
            ORDER BY sg.is_primary_contact DESC
            LIMIT 1`, [schoolId, studentId.trim(), fullName.trim(), email.trim(), phone?.trim() || null]);
        if (!guardianResult.rows[0]) {
            await client.query("ROLLBACK");
            return res.status(403).json({ success: false, message: "No matching guardian record was found for that student ID. Ask the school to add your contact details first." });
        }
        const guardian = guardianResult.rows[0];
        if (guardian.user_id) {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "This guardian contact already has a parent portal account." });
        }
        const existing = await client.query("SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL LIMIT 1", [email.trim().toLowerCase()]);
        if (existing.rows[0]) {
            await client.query("ROLLBACK");
            return res.status(409).json({ success: false, message: "That email is already in use." });
        }
        const roleResult = await client.query("SELECT id FROM roles WHERE role_code = 'parent' AND is_active = TRUE AND deleted_at IS NULL LIMIT 1");
        if (!roleResult.rows[0]) throw Object.assign(new Error("Parent portal role is not configured."), { statusCode: 503 });
        const passwordHash = await bcrypt.hash(password, 12);
        const user = (await client.query(`INSERT INTO users (school_id, email, username, phone_number, password_hash, account_status, must_change_password) VALUES ($1,$2,$3,$4,$5,'active',FALSE) RETURNING id`, [schoolId, email.trim().toLowerCase(), email.trim().toLowerCase().split("@")[0], phone?.trim() || null, passwordHash])).rows[0];
        await client.query("INSERT INTO user_roles (user_id, role_id, school_id) VALUES ($1,$2,$3)", [user.id, roleResult.rows[0].id, schoolId]);
        await client.query("UPDATE guardians SET user_id = $1, updated_at = NOW() WHERE id = $2", [user.id, guardian.guardian_id]);
        await client.query("COMMIT");
        return res.status(201).json({ success: true, message: "Parent portal account created. You can now sign in." });
    } catch (error) {
        await client.query("ROLLBACK");
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That email or phone number is already in use." });
        if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
        console.error("Parent registration error:", error);
        return res.status(500).json({ success: false, message: "Unable to create parent portal account." });
    } finally { client.release(); }
}

/*
 * Manual repair utility for legacy teacher accounts.
 * The system currently operates as a single-school system.
 */
async function setTeacherSchool(req, res) {
    try {
        if (req.user.role !== "teacher") {
            return res.status(403).json({
                success: false,
                message:
                    "Only teachers can be associated with a school.",
            });
        }

        let schoolId;
        let schoolResult;

        try {
            schoolId = await getSchoolId();

            schoolResult = await pool.query(
                `
                SELECT
                    id,
                    school_code,
                    school_name
                FROM schools
                WHERE id = $1
                `,
                [schoolId]
            );
        } catch (schoolError) {
            console.error(
                "Set teacher school lookup error:",
                schoolError
            );

            return res.status(404).json({
                success: false,
                message: "School not found or inactive.",
            });
        }

        await pool.query(
            `
            UPDATE users
            SET
                school_id = $1,
                updated_at = NOW()
            WHERE id = $2
              AND deleted_at IS NULL
            `,
            [schoolId, req.user.id]
        );

        return res.status(200).json({
            success: true,
            message: "Teacher successfully associated with school.",
            school: schoolResult.rows[0],
        });
    } catch (error) {
        console.error("Set teacher school error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to associate teacher with school.",
        });
    }
}

module.exports = {
    login,
    changePassword,
    register,
    setTeacherSchool,
    registerParent,
};