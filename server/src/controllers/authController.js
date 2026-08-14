const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../../config/database");

async function login(req, res) {
    const { email, password } = req.body;

    try {
        // Validate request
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email/username and password are required.",
            });
        }

        // Find the user by email or username
        const userResult = await pool.query(
            `
            SELECT
                id,
                school_id,
                email,
                username,
                password_hash,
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

        // Check account status
        if (user.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active.",
            });
        }

        // Check temporary lock
        if (
            user.locked_until &&
            new Date(user.locked_until).getTime() > Date.now()
        ) {
            return res.status(423).json({
                success: false,
                message: "Your account is temporarily locked. Please try again later.",
            });
        }

        // Verify password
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
                    user.school_id,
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

        // Get the user's role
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

        // Update successful login information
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

        // Create session identifier
        const sessionId = crypto.randomUUID();

        // Record successful login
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
                user.school_id,
                req.ip,
                req.get("user-agent"),
                sessionId,
            ]
        );

        // Generate JWT
        const token = jwt.sign(
            {
                sub: user.id,
                role,
                schoolId: user.school_id,
                sessionId,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            }
        );

        // Return exactly what the frontend expects
        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                name: user.username || user.email,
                email: user.email,
                role,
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

async function register(req, res) {
  const { fullName, email, role, password } = req.body;

  try {
    if (!fullName || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
      [email]
    );

    if (existing.rows.length) {
      return res.status(409).json({
        success: false,
        message: "Email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const username = fullName.trim().toLowerCase().replace(/\s+/g, ".");

    const userResult = await pool.query(
      `
      INSERT INTO users
      (email, username, password_hash, account_status, must_change_password)
      VALUES ($1,$2,$3,'active',FALSE)
      RETURNING id,email,username
      `,
      [email, username, hashedPassword]
    );

    const roleResult = await pool.query(
      "SELECT id FROM roles WHERE role_code = $1 LIMIT 1",
      [role]
    );

    if (!roleResult.rows.length) {
      return res.status(400).json({
        success: false,
        message: "Invalid role.",
      });
    }

    await pool.query(
      `
      INSERT INTO user_roles(user_id, role_id)
      VALUES($1,$2)
      `,
      [userResult.rows[0].id, roleResult.rows[0].id]
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
}

module.exports = {
  login,
  register,
};