const bcrypt = require("bcrypt");
const pool = require("../../config/database");

const allowedRoles = new Set(["admin", "teacher"]);
const allowedStatuses = new Set(["active", "inactive"]);

function splitName(fullName) {
    const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    return { firstName: parts[0] || "", lastName: parts.slice(1).join(" ") || parts[0] || "" };
}

function validateInput({ fullName, email, role, password, status }) {
    if (!String(fullName || "").trim() || !String(email || "").trim() || !allowedRoles.has(role)) return "Name, email, and a valid role are required.";
    if (password !== undefined && String(password).length < 8) return "Password must be at least 8 characters.";
    if (status !== undefined && !allowedStatuses.has(status)) return "Choose active or disabled status.";
    return "";
}

const userSelect = `
    SELECT u.id, u.email, u.username, u.account_status, u.created_at,
           r.role_code AS role, r.role_name,
           COALESCE(NULLIF(TRIM(CONCAT_WS(' ', t.first_name, t.middle_name, t.last_name)), ''), u.username, u.email) AS name,
           t.id AS teacher_id, t.employee_number
    FROM users u
    JOIN user_roles ur ON ur.user_id = u.id AND ur.school_id = u.school_id
    JOIN roles r ON r.id = ur.role_id AND r.is_active = TRUE AND r.deleted_at IS NULL
    LEFT JOIN teachers t ON t.user_id = u.id AND t.deleted_at IS NULL
`;

async function listUsers(schoolId) {
    const result = await pool.query(`${userSelect} WHERE u.school_id = $1 AND u.deleted_at IS NULL AND r.role_code IN ('admin', 'teacher') ORDER BY name`, [schoolId]);
    return result.rows;
}

async function getUser(schoolId, userId) {
    const user = (await pool.query(`${userSelect} WHERE u.id = $1 AND u.school_id = $2 AND u.deleted_at IS NULL AND r.role_code IN ('admin', 'teacher') LIMIT 1`, [userId, schoolId])).rows[0];
    if (!user) return null;
    if (user.role === "teacher") {
        user.assignments = (await pool.query(`SELECT cg.class_name, s.subject_name FROM teacher_subject_assignments tsa JOIN class_groups cg ON cg.id = tsa.class_group_id JOIN subjects s ON s.id = tsa.subject_id WHERE tsa.teacher_id = $1 AND tsa.school_id = $2 AND tsa.deleted_at IS NULL ORDER BY cg.class_name, s.subject_name`, [user.teacher_id, schoolId])).rows;
    } else user.assignments = [];
    return user;
}

async function createUser({ schoolId, createdByUserId, fullName, email, role, password, status = "active" }) {
    if (role === "admin") throw Object.assign(new Error("Administrator accounts must be provisioned directly in the database."), { statusCode: 403 });
    const validationError = validateInput({ fullName, email, role, password, status });
    if (validationError) throw Object.assign(new Error(validationError), { statusCode: 400 });
    const { firstName, lastName } = splitName(fullName);
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const roleResult = await client.query("SELECT id FROM roles WHERE role_code = $1 AND is_active = TRUE AND deleted_at IS NULL LIMIT 1", [role]);
        if (!roleResult.rows[0]) throw Object.assign(new Error("That role is not configured."), { statusCode: 400 });
        const usernameBase = email.trim().toLowerCase().split("@")[0].replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || `user${Date.now()}`;
        const username = `${usernameBase}.${Date.now().toString().slice(-6)}`;
        const passwordHash = await bcrypt.hash(password, 12);
        const user = (await client.query(`INSERT INTO users (school_id, email, username, password_hash, account_status, must_change_password, created_by_user_id) VALUES ($1, $2, $3, $4, $5, TRUE, $6) RETURNING id`, [schoolId, email.trim().toLowerCase(), username, passwordHash, status, createdByUserId])).rows[0];
        await client.query("INSERT INTO user_roles (user_id, role_id, school_id, assigned_by_user_id) VALUES ($1, $2, $3, $4)", [user.id, roleResult.rows[0].id, schoolId, createdByUserId]);
        if (role === "teacher") await client.query("INSERT INTO teachers (school_id, user_id, employee_number, first_name, last_name, email, employment_status, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)", [schoolId, user.id, `TCH-${Date.now()}`, firstName, lastName, email.trim().toLowerCase(), status === "active" ? "active" : "inactive", createdByUserId]);
        await client.query("COMMIT");
        return getUser(schoolId, user.id);
    } catch (error) { await client.query("ROLLBACK"); if (error.code === "23505") throw Object.assign(new Error("That email is already in use."), { statusCode: 409 }); throw error; } finally { client.release(); }
}

async function updateUser({ schoolId, updatedByUserId, userId, fullName, email, role, status }) {
    const validationError = validateInput({ fullName, email, role, status });
    if (validationError) throw Object.assign(new Error(validationError), { statusCode: 400 });
    const existing = await getUser(schoolId, userId);
    if (!existing) return null;
    if (existing.role !== role) throw Object.assign(new Error("User roles cannot be changed after account creation."), { statusCode: 400 });
    const { firstName, lastName } = splitName(fullName);
    try {
        await pool.query("UPDATE users SET email = $1, account_status = $2, updated_by_user_id = $3, updated_at = NOW() WHERE id = $4 AND school_id = $5 AND deleted_at IS NULL", [email.trim().toLowerCase(), status, updatedByUserId, userId, schoolId]);
        if (role === "teacher") await pool.query("UPDATE teachers SET first_name = $1, last_name = $2, email = $3, employment_status = $4, updated_by_user_id = $5, updated_at = NOW() WHERE user_id = $6 AND school_id = $7 AND deleted_at IS NULL", [firstName, lastName, email.trim().toLowerCase(), status === "active" ? "active" : "inactive", updatedByUserId, userId, schoolId]);
        return getUser(schoolId, userId);
    } catch (error) { if (error.code === "23505") throw Object.assign(new Error("That email is already in use."), { statusCode: 409 }); throw error; }
}

async function updateUserStatus(schoolId, userId, status, updatedByUserId) {
    if (!allowedStatuses.has(status)) throw Object.assign(new Error("Choose active or disabled status."), { statusCode: 400 });
    const result = await pool.query("UPDATE users SET account_status = $1, updated_by_user_id = $2, updated_at = NOW() WHERE id = $3 AND school_id = $4 AND deleted_at IS NULL RETURNING id", [status, updatedByUserId, userId, schoolId]);
    return result.rows[0] ? getUser(schoolId, userId) : null;
}

async function resetPassword(schoolId, userId, password, updatedByUserId) {
    if (String(password || "").length < 8) throw Object.assign(new Error("Password must be at least 8 characters."), { statusCode: 400 });
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query("UPDATE users SET password_hash = $1, must_change_password = TRUE, password_changed_at = NOW(), updated_by_user_id = $2, updated_at = NOW() WHERE id = $3 AND school_id = $4 AND deleted_at IS NULL RETURNING id", [passwordHash, updatedByUserId, userId, schoolId]);
    if (!result.rows[0]) throw Object.assign(new Error("User not found."), { statusCode: 404 });
}

module.exports = { listUsers, getUser, createUser, updateUser, updateUserStatus, resetPassword };