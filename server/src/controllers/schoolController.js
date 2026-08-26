const pool = require("../../config/database");

async function createSchool(req, res) {
    const {
        schoolCode,
        schoolName,
        registrationNumber,
        ministryRegistrationNumber,
        schoolType,
        ownershipType,
        email,
        phoneNumber,
        website,
        timezone,
        currencyCode,
    } = req.body;

    try {
        if (!schoolCode || !schoolName) {
            return res.status(400).json({
                success: false,
                message: "School code and school name are required.",
            });
        }

        const existingSchool = await pool.query(
            "SELECT id FROM schools WHERE instance_key = TRUE LIMIT 1"
        );

        if (existingSchool.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This system already has a school configured.",
            });
        }

        const result = await pool.query(
            `
            INSERT INTO schools (
                instance_key,
                school_code,
                school_name,
                registration_number,
                ministry_registration_number,
                school_type,
                ownership_type,
                email,
                phone_number,
                website,
                timezone,
                currency_code
            )
            VALUES (
                TRUE, $1, $2, $3, $4, $5,
                $6, $7, $8, $9, $10, $11
            )
            RETURNING
                id,
                school_code,
                school_name,
                registration_number,
                ministry_registration_number,
                school_type,
                ownership_type,
                email,
                phone_number,
                website,
                timezone,
                currency_code,
                is_active,
                created_at,
                updated_at
            `,
            [
                schoolCode.trim(),
                schoolName.trim(),
                registrationNumber || null,
                ministryRegistrationNumber || null,
                schoolType || "secondary",
                ownershipType || null,
                email || null,
                phoneNumber || null,
                website || null,
                timezone || "Africa/Blantyre",
                currencyCode || "MWK",
            ]
        );

        return res.status(201).json({
            success: true,
            message: "School created successfully.",
            school: result.rows[0],
        });
    } catch (error) {
        console.error("Create school error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create school.",
        });
    }
}

async function getSchools(req, res) {
    try {
        const result = await pool.query(
            `
            SELECT
                id,
                school_code,
                school_name,
                school_type,
                ownership_type,
                email,
                phone_number,
                website,
                timezone,
                currency_code,
                is_active
                        FROM schools
                        WHERE instance_key = TRUE
                            AND is_active = TRUE
              AND deleted_at IS NULL
            ORDER BY school_name ASC
            `
        );

        return res.json({
            success: true,
            school: result.rows[0] || null,
        });
    } catch (error) {
        console.error("Get schools error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load schools.",
        });
    }
}

module.exports = {
    createSchool,
    getSchools,
};