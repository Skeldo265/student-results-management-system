const pool = require("../../config/database");

async function getAdminDashboard(req, res) {
    const client = await pool.connect();

    try {
        const userId = req.user.id;
        const schoolId = req.user.schoolId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authenticated user ID is missing.",
            });
        }

        if (!schoolId) {
            return res.status(403).json({
                success: false,
                message: "Admin is not associated with a school.",
            });
        }

        /*
         * ------------------------------------------------------------
         * 1. School (single-school system — this should always exist)
         * ------------------------------------------------------------
         */

        const schoolResult = await client.query(
            `
            SELECT id, school_name, school_code
            FROM schools
            WHERE id = $1
              AND deleted_at IS NULL
            LIMIT 1
            `,
            [schoolId]
        );

        const school = schoolResult.rows[0] || null;

        /*
         * ------------------------------------------------------------
         * 2. Current academic year (optional — may not exist yet)
         * ------------------------------------------------------------
         */

        let academicYearId = null;
        let academicYearLabel = null;

        try {
            const yearResult = await client.query(
                `
                SELECT id, year_label
                FROM academic_years
                WHERE school_id = $1
                  AND is_current = TRUE
                  AND deleted_at IS NULL
                LIMIT 1
                `,
                [schoolId]
            );

            if (yearResult.rows.length > 0) {
                academicYearId = yearResult.rows[0].id;
                academicYearLabel = yearResult.rows[0].year_label;
            }
        } catch (yearError) {
            console.error(
                "Admin dashboard academic year lookup error:",
                yearError
            );
        }

        const setupStatus = {
            hasAcademicYear: Boolean(academicYearId),
        };

        /*
         * ------------------------------------------------------------
         * 3. Headline stats — independent of academic year setup
         * ------------------------------------------------------------
         */

        let stats = {
            totalStudents: 0,
            totalTeachers: 0,
            totalSubjects: 0,
            totalClasses: 0,
        };

        try {
            const statsResult = await client.query(
                `
                SELECT
                    (
                        SELECT COUNT(*)
                        FROM students
                        WHERE school_id = $1
                          AND enrollment_status = 'active'
                          AND deleted_at IS NULL
                    ) AS total_students,

                    (
                        SELECT COUNT(*)
                        FROM teachers
                        WHERE school_id = $1
                          AND employment_status = 'active'
                          AND deleted_at IS NULL
                    ) AS total_teachers,

                    (
                        SELECT COUNT(*)
                        FROM subjects
                        WHERE school_id = $1
                          AND deleted_at IS NULL
                    ) AS total_subjects,

                    (
                        SELECT COUNT(*)
                        FROM class_groups
                        WHERE school_id = $1
                          AND is_active = TRUE
                          AND deleted_at IS NULL
                    ) AS total_classes
                `,
                [schoolId]
            );

            const row = statsResult.rows[0];

            stats = {
                totalStudents: Number(row.total_students),
                totalTeachers: Number(row.total_teachers),
                totalSubjects: Number(row.total_subjects),
                totalClasses: Number(row.total_classes),
            };
        } catch (statsError) {
            console.error(
                "Admin dashboard stats lookup error:",
                statsError
            );
        }

        /*
         * ------------------------------------------------------------
         * 4. Student overview — gender split + recent registrations
         * ------------------------------------------------------------
         */

        let studentOverview = {
            totalStudents: stats.totalStudents,
            maleStudents: 0,
            femaleStudents: 0,
            recentlyRegistered: 0,
        };

        try {
            const overviewResult = await client.query(
                `
                SELECT
                    COUNT(*) FILTER (
                        WHERE gender ILIKE 'male'
                    ) AS male_students,

                    COUNT(*) FILTER (
                        WHERE gender ILIKE 'female'
                    ) AS female_students,

                    COUNT(*) FILTER (
                        WHERE admission_date >= CURRENT_DATE - INTERVAL '30 days'
                    ) AS recently_registered

                FROM students
                WHERE school_id = $1
                  AND enrollment_status = 'active'
                  AND deleted_at IS NULL
                `,
                [schoolId]
            );

            const row = overviewResult.rows[0];

            studentOverview = {
                totalStudents: stats.totalStudents,
                maleStudents: Number(row.male_students),
                femaleStudents: Number(row.female_students),
                recentlyRegistered: Number(row.recently_registered),
            };
        } catch (overviewError) {
            console.error(
                "Admin dashboard student overview lookup error:",
                overviewError
            );
        }

        /*
         * ------------------------------------------------------------
         * 5. Enrollment by form level — real capacity vs. real enrollment
         * ------------------------------------------------------------
         *
         * Only meaningful once an academic year and classes exist.
         * Empty when setup isn't complete yet — no placeholder bars.
         */

        let enrollmentByForm = [];

        if (academicYearId) {
            try {
                const enrollmentResult = await client.query(
                    `
                    SELECT
                        fl.id AS form_level_id,
                        fl.form_name,
                        fl.sort_order,
                        COALESCE(SUM(cg.capacity), 0) AS total_capacity,
                        COUNT(DISTINCT sch.student_id) AS enrolled_students

                    FROM form_levels fl

                    INNER JOIN class_groups cg
                        ON cg.form_level_id = fl.id
                        AND cg.school_id = fl.school_id
                        AND cg.academic_year_id = $2
                        AND cg.is_active = TRUE
                        AND cg.deleted_at IS NULL

                    LEFT JOIN student_class_history sch
                        ON sch.class_group_id = cg.id
                        AND sch.school_id = cg.school_id
                        AND sch.deleted_at IS NULL
                        AND sch.start_date <= CURRENT_DATE
                        AND (
                            sch.end_date IS NULL
                            OR sch.end_date >= CURRENT_DATE
                        )

                    WHERE fl.school_id = $1
                      AND fl.deleted_at IS NULL

                    GROUP BY fl.id, fl.form_name, fl.sort_order
                    ORDER BY fl.sort_order
                    `,
                    [schoolId, academicYearId]
                );

                enrollmentByForm = enrollmentResult.rows.map((row) => {
                    const capacity = Number(row.total_capacity);
                    const enrolled = Number(row.enrolled_students);

                    return {
                        formName: row.form_name,
                        enrolled,
                        capacity,
                        capacityPercent:
                            capacity > 0
                                ? Math.round((enrolled / capacity) * 100)
                                : null,
                    };
                });
            } catch (enrollmentError) {
                console.error(
                    "Admin dashboard enrollment lookup error:",
                    enrollmentError
                );
            }
        }

        /*
         * ------------------------------------------------------------
         * 6. Recent activity — school-wide, not scoped to this admin
         * ------------------------------------------------------------
         */

        let activity = [];

        try {
            const activityResult = await client.query(
                `
                SELECT id, activity_type, activity_details, occurred_at
                FROM user_activity_logs
                WHERE school_id = $1
                ORDER BY occurred_at DESC
                LIMIT 10
                `,
                [schoolId]
            );

            activity = activityResult.rows.map((item) => ({
                id: item.id,
                type: item.activity_type,
                details: item.activity_details,
                occurredAt: item.occurred_at,
            }));
        } catch (activityError) {
            console.error(
                "Admin dashboard activity lookup error:",
                activityError
            );
        }

        /*
         * ------------------------------------------------------------
         * 7. Return dashboard
         * ------------------------------------------------------------
         */

        return res.status(200).json({
            success: true,
            data: {
                setupStatus,

                school: school
                    ? {
                          id: school.id,
                          name: school.school_name,
                          code: school.school_code,
                      }
                    : null,

                academicYear: {
                    id: academicYearId,
                    label: academicYearLabel,
                },

                stats,
                studentOverview,
                enrollmentByForm,
                activity,
            },
        });
    } catch (error) {
        console.error("Admin dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load admin dashboard.",
        });
    } finally {
        client.release();
    }
}

module.exports = {
    getAdminDashboard,
};