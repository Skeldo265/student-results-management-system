const pool = require("./database");

let cachedSchoolId = null;

/*
 * This backend serves exactly one school. Every part of the app
 * should resolve the school through this function rather than
 * trusting a school_id read off a user row or a JWT payload —
 * there is only ever one correct value, so we look it up once
 * from the "instance" school and reuse it.
 */
async function getSchoolId() {
    if (cachedSchoolId) {
        return cachedSchoolId;
    }

    const result = await pool.query(
        `
        SELECT id
        FROM schools
        WHERE instance_key = TRUE
          AND is_active = TRUE
          AND deleted_at IS NULL
        LIMIT 1
        `
    );

    if (result.rows.length === 0) {
        throw new Error(
            "No active instance school is configured (schools.instance_key = TRUE)."
        );
    }

    cachedSchoolId = result.rows[0].id;
    return cachedSchoolId;
}

module.exports = { getSchoolId };