const pool = require("../../config/database");

const roles = [
    {
        roleCode: "admin",
        roleName: "Administrator",
        description: "System administrator",
    },
    {
        roleCode: "teacher",
        roleName: "Teacher",
        description: "Teacher account",
    },
    {
        roleCode: "student",
        roleName: "Student",
        description: "Student account",
    },
    {
        roleCode: "parent",
        roleName: "Parent",
        description: "Parent or guardian account",
    },
];

async function seedRoles() {
    try {
        for (const role of roles) {
            await pool.query(
                `
                INSERT INTO roles (
                    role_code,
                    role_name,
                    description,
                    is_system_role,
                    is_active
                )
                VALUES ($1, $2, $3, TRUE, TRUE)
                ON CONFLICT (role_code) DO NOTHING
                `,
                [
                    role.roleCode,
                    role.roleName,
                    role.description,
                ]
            );
        }

        console.log("Roles seeded successfully.");
    } catch (error) {
        console.error("Role seeding failed:", error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

seedRoles();