const pool = require("../../config/database");

function splitName(fullName) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    return {
        firstName: parts[0] || "",
        lastName: parts.slice(1).join(" ") || parts[0] || "",
    };
}

async function getCurrentUser(userId) {
    const result = await pool.query(`
        SELECT u.id, u.email, u.username, u.phone_number, r.role_code AS role,
               COALESCE(NULLIF(TRIM(CONCAT_WS(' ', t.first_name, t.last_name)), ''), u.username, u.email) AS name,
               t.first_name, t.last_name, t.middle_name, t.employee_number
        FROM users u
        LEFT JOIN user_roles ur ON ur.user_id = u.id
        LEFT JOIN roles r ON r.id = ur.role_id AND r.is_active = TRUE AND r.deleted_at IS NULL
        LEFT JOIN teachers t ON t.user_id = u.id AND t.deleted_at IS NULL
        WHERE u.id = $1 AND u.deleted_at IS NULL
        ORDER BY r.role_code
        LIMIT 1
    `, [userId]);

    return result.rows[0] || null;
}

async function updateCurrentUser(userId, input) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const current = await client.query(`
            SELECT u.id, u.email, u.username, u.phone_number, r.role_code AS role,
                   t.id AS teacher_id, t.first_name, t.last_name, t.middle_name
            FROM users u
            LEFT JOIN user_roles ur ON ur.user_id = u.id
            LEFT JOIN roles r ON r.id = ur.role_id AND r.is_active = TRUE AND r.deleted_at IS NULL
            LEFT JOIN teachers t ON t.user_id = u.id AND t.deleted_at IS NULL
            WHERE u.id = $1 AND u.deleted_at IS NULL
            LIMIT 1
        `, [userId]);
        if (!current.rows[0]) throw Object.assign(new Error("User account was not found."), { status: 404 });

        const user = current.rows[0];
        const name = input.fullName?.trim() || [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;
        const { firstName, lastName } = splitName(name);
        const email = input.email?.trim().toLowerCase() || user.email;
        const username = input.username?.trim().toLowerCase() || user.username;
        const phoneNumber = input.phoneNumber?.trim() || null;

        const updated = await client.query(`
            UPDATE users
            SET email = $1, username = $2, phone_number = $3, updated_by_user_id = $4, updated_at = NOW()
            WHERE id = $4 AND deleted_at IS NULL
            RETURNING id, email, username, phone_number
        `, [email, username, phoneNumber, userId]);

        if (user.teacher_id) {
            await client.query(`
                UPDATE teachers
                SET first_name = $1, last_name = $2, email = $3, phone_number = $4,
                    updated_by_user_id = $5, updated_at = NOW()
                WHERE id = $6 AND deleted_at IS NULL
            `, [firstName, lastName, email, phoneNumber, userId, user.teacher_id]);
        }

        await client.query("COMMIT");
        return getCurrentUser(userId);
    } catch (error) {
        await client.query("ROLLBACK");
        if (error.code === "23505") throw Object.assign(new Error("Email, username, or phone number is already in use."), { status: 409 });
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { getCurrentUser, updateCurrentUser };