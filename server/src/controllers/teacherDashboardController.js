const pool = require("../../config/database");

async function getTeacherDashboard(req, res) {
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
                message: "Teacher is not associated with a school.",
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
         * 2. Teacher profile
         * ------------------------------------------------------------
         *
         * A user with the "teacher" role but no matching row here is
         * a normal, expected state right after registration — not a
         * server error. The frontend should treat this as "profile
         * setup required," not as a failure to load the dashboard.
         */

        const teacherResult = await client.query(
            `
            SELECT
                id AS teacher_id,
                user_id,
                first_name,
                middle_name,
                last_name,
                employee_number,
                email AS teacher_email,
                phone_number AS teacher_phone
            FROM teachers
            WHERE user_id = $1
              AND school_id = $2
              AND deleted_at IS NULL
            LIMIT 1
            `,
            [userId, schoolId]
        );

        if (teacherResult.rows.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    profileComplete: false,
                    school: school
                        ? {
                              id: school.id,
                              name: school.school_name,
                              code: school.school_code,
                          }
                        : null,
                    message:
                        "Your teacher profile has not been set up yet. Please complete your profile to continue.",
                },
            });
        }

        const teacher = teacherResult.rows[0];

        /*
         * ------------------------------------------------------------
         * 3. Current academic year + term (optional — may not exist yet)
         * ------------------------------------------------------------
         */

        let academicYearId = null;
        let academicPeriod = {
            yearId: null,
            yearLabel: null,
            termId: null,
            termNumber: null,
            termName: null,
        };

        try {
            const periodResult = await client.query(
                `
                SELECT
                    ay.id AS academic_year_id,
                    ay.year_label,
                    at.id AS academic_term_id,
                    at.term_number,
                    at.term_name
                FROM academic_years ay
                LEFT JOIN academic_terms at
                    ON at.academic_year_id = ay.id
                    AND at.is_current = TRUE
                    AND at.deleted_at IS NULL
                WHERE ay.school_id = $1
                  AND ay.is_current = TRUE
                  AND ay.deleted_at IS NULL
                LIMIT 1
                `,
                [schoolId]
            );

            if (periodResult.rows.length > 0) {
                const period = periodResult.rows[0];

                academicYearId = period.academic_year_id;

                academicPeriod = {
                    yearId: period.academic_year_id,
                    yearLabel: period.year_label,
                    termId: period.academic_term_id,
                    termNumber: period.term_number,
                    termName: period.term_name,
                };
            }
        } catch (periodError) {
            console.error(
                "Teacher dashboard academic period lookup error:",
                periodError
            );
        }

        const setupStatus = {
            hasAcademicYear: Boolean(academicYearId),
        };

        /*
         * ------------------------------------------------------------
         * 4. Dashboard statistics (empty/zero when no academic year yet)
         * ------------------------------------------------------------
         */

        let stats = {
            myClasses: 0,
            mySubjects: 0,
            pendingMarks: 0,
            publishedResults: 0,
        };

        if (academicYearId) {
            try {
                const statsResult = await client.query(
                    `
                    SELECT
                        (
                            SELECT COUNT(DISTINCT tca.class_group_id)
                            FROM teacher_class_assignments tca
                            WHERE tca.teacher_id = $1
                              AND tca.school_id = $2
                              AND tca.academic_year_id = $3
                              AND tca.is_active = TRUE
                              AND tca.deleted_at IS NULL
                        ) AS my_classes,

                        (
                            SELECT COUNT(DISTINCT tsa.subject_id)
                            FROM teacher_subject_assignments tsa
                            WHERE tsa.teacher_id = $1
                              AND tsa.school_id = $2
                              AND tsa.academic_year_id = $3
                              AND tsa.is_active IS NOT FALSE
                              AND tsa.deleted_at IS NULL
                        ) AS my_subjects,

                        (
                            SELECT COUNT(*)
                            FROM (
                                SELECT
                                    es.id AS exam_subject_id,
                                    cgh.student_id
                                FROM teacher_subject_assignments tsa

                                INNER JOIN exams e
                                    ON e.class_group_id = tsa.class_group_id
                                    AND e.academic_year_id = tsa.academic_year_id
                                    AND e.school_id = tsa.school_id
                                    AND e.deleted_at IS NULL

                                INNER JOIN exam_subjects es
                                    ON es.exam_id = e.id
                                    AND es.subject_id = tsa.subject_id
                                    AND es.school_id = tsa.school_id
                                    AND es.deleted_at IS NULL

                                INNER JOIN (
                                    SELECT DISTINCT
                                        sch.student_id,
                                        sch.class_group_id
                                    FROM student_class_history sch
                                    WHERE sch.school_id = $2
                                      AND sch.deleted_at IS NULL
                                      AND sch.start_date <= CURRENT_DATE
                                      AND (
                                          sch.end_date IS NULL
                                          OR sch.end_date >= CURRENT_DATE
                                      )
                                ) cgh
                                    ON cgh.class_group_id = tsa.class_group_id

                                LEFT JOIN student_marks sm
                                    ON sm.exam_subject_id = es.id
                                    AND sm.student_id = cgh.student_id
                                    AND sm.deleted_at IS NULL

                                WHERE tsa.teacher_id = $1
                                  AND tsa.school_id = $2
                                  AND tsa.academic_year_id = $3
                                  AND tsa.deleted_at IS NULL
                                  AND e.status IN ('scheduled', 'active', 'locked')
                                  AND sm.id IS NULL

                                GROUP BY es.id, cgh.student_id
                            ) pending
                        ) AS pending_marks,

                        (
                            SELECT COUNT(DISTINCT srs.id)
                            FROM student_result_summaries srs
                            INNER JOIN teacher_class_assignments tca
                                ON tca.class_group_id = srs.class_group_id
                                AND tca.academic_year_id = srs.academic_year_id
                                AND tca.school_id = srs.school_id
                            WHERE tca.teacher_id = $1
                              AND tca.school_id = $2
                              AND srs.academic_year_id = $3
                              AND srs.is_published = TRUE
                              AND srs.deleted_at IS NULL
                              AND tca.deleted_at IS NULL
                        ) AS published_results
                    `,
                    [teacher.teacher_id, schoolId, academicYearId]
                );

                const row = statsResult.rows[0];

                stats = {
                    myClasses: Number(row.my_classes),
                    mySubjects: Number(row.my_subjects),
                    pendingMarks: Number(row.pending_marks),
                    publishedResults: Number(row.published_results),
                };
            } catch (statsError) {
                console.error(
                    "Teacher dashboard stats lookup error:",
                    statsError
                );
            }
        }

        /*
         * ------------------------------------------------------------
         * 5. Teacher's classes (empty when no assignments/academic year yet)
         * ------------------------------------------------------------
         */

        let classes = [];

        if (academicYearId) {
            try {
                const classesResult = await client.query(
                    `
                    SELECT
                        cg.id AS class_group_id,
                        cg.class_code,
                        cg.class_name,
                        fl.form_name,
                        st.stream_name,
                        COUNT(DISTINCT sch.student_id) AS students,
                        sub.id AS subject_id,
                        sub.subject_name,
                        sub.short_name,
                        ay.year_label
                    FROM teacher_subject_assignments tsa

                    INNER JOIN class_groups cg
                        ON cg.id = tsa.class_group_id
                        AND cg.school_id = tsa.school_id
                        AND cg.deleted_at IS NULL

                    INNER JOIN form_levels fl
                        ON fl.id = cg.form_level_id
                        AND fl.deleted_at IS NULL

                    LEFT JOIN streams st
                        ON st.id = cg.stream_id
                        AND st.deleted_at IS NULL

                    INNER JOIN subjects sub
                        ON sub.id = tsa.subject_id
                        AND sub.school_id = tsa.school_id
                        AND sub.deleted_at IS NULL

                    INNER JOIN academic_years ay
                        ON ay.id = tsa.academic_year_id
                        AND ay.deleted_at IS NULL

                    LEFT JOIN student_class_history sch
                        ON sch.class_group_id = cg.id
                        AND sch.school_id = cg.school_id
                        AND sch.deleted_at IS NULL
                        AND sch.start_date <= CURRENT_DATE
                        AND (
                            sch.end_date IS NULL
                            OR sch.end_date >= CURRENT_DATE
                        )

                    WHERE tsa.teacher_id = $1
                      AND tsa.school_id = $2
                      AND tsa.academic_year_id = $3
                      AND tsa.deleted_at IS NULL

                    GROUP BY
                        cg.id, cg.class_code, cg.class_name,
                        fl.form_name, st.stream_name,
                        sub.id, sub.subject_name, sub.short_name,
                        ay.year_label

                    ORDER BY fl.sort_order, cg.class_name, sub.subject_name
                    `,
                    [teacher.teacher_id, schoolId, academicYearId]
                );

                classes = classesResult.rows.map((item) => ({
                    id: item.class_group_id,
                    classCode: item.class_code,
                    className: item.class_name,
                    formName: item.form_name,
                    streamName: item.stream_name,
                    students: Number(item.students),
                    subject: {
                        id: item.subject_id,
                        name: item.subject_name,
                        shortName: item.short_name,
                    },
                    academicYear: item.year_label,
                }));
            } catch (classesError) {
                console.error(
                    "Teacher dashboard classes lookup error:",
                    classesError
                );
            }
        }

        /*
         * ------------------------------------------------------------
         * 6. Recent examinations (empty when none exist yet)
         * ------------------------------------------------------------
         */

        let recentExams = [];

        if (academicYearId) {
            try {
                const examsResult = await client.query(
                    `
                    SELECT DISTINCT
                        e.id,
                        e.exam_name,
                        e.exam_code,
                        e.exam_date,
                        e.status,
                        cg.class_name,
                        sub.subject_name
                    FROM exams e

                    INNER JOIN class_groups cg
                        ON cg.id = e.class_group_id
                        AND cg.deleted_at IS NULL

                    INNER JOIN exam_subjects es
                        ON es.exam_id = e.id
                        AND es.deleted_at IS NULL

                    INNER JOIN teacher_subject_assignments tsa
                        ON tsa.class_group_id = e.class_group_id
                        AND tsa.subject_id = es.subject_id
                        AND tsa.academic_year_id = e.academic_year_id
                        AND tsa.school_id = e.school_id
                        AND tsa.teacher_id = $1
                        AND tsa.deleted_at IS NULL

                    INNER JOIN subjects sub
                        ON sub.id = es.subject_id
                        AND sub.deleted_at IS NULL

                    WHERE e.school_id = $2
                      AND e.academic_year_id = $3
                      AND e.deleted_at IS NULL

                    ORDER BY e.exam_date DESC NULLS LAST
                    LIMIT 10
                    `,
                    [teacher.teacher_id, schoolId, academicYearId]
                );

                recentExams = examsResult.rows.map((exam) => ({
                    id: exam.id,
                    name: exam.exam_name,
                    code: exam.exam_code,
                    subject: exam.subject_name,
                    className: exam.class_name,
                    date: exam.exam_date,
                    status: exam.status,
                }));
            } catch (examsError) {
                console.error(
                    "Teacher dashboard exams lookup error:",
                    examsError
                );
            }
        }

        /*
         * ------------------------------------------------------------
         * 7. Recent teacher activity (empty when none logged yet)
         * ------------------------------------------------------------
         */

        let activity = [];

        try {
            const activityResult = await client.query(
                `
                SELECT id, activity_type, activity_details, occurred_at
                FROM user_activity_logs
                WHERE user_id = $1
                  AND school_id = $2
                ORDER BY occurred_at DESC
                LIMIT 10
                `,
                [userId, schoolId]
            );

            activity = activityResult.rows.map((item) => ({
                id: item.id,
                type: item.activity_type,
                details: item.activity_details,
                occurredAt: item.occurred_at,
            }));
        } catch (activityError) {
            console.error(
                "Teacher dashboard activity lookup error:",
                activityError
            );
        }

        /*
         * ------------------------------------------------------------
         * 8. Return dashboard
         * ------------------------------------------------------------
         */

        const teacherName = [
            teacher.first_name,
            teacher.middle_name,
            teacher.last_name,
        ]
            .filter(Boolean)
            .join(" ");

        return res.status(200).json({
            success: true,
            data: {
                profileComplete: true,
                setupStatus,

                teacher: {
                    id: teacher.teacher_id,
                    userId: teacher.user_id,
                    name: teacherName,
                    firstName: teacher.first_name,
                    middleName: teacher.middle_name,
                    lastName: teacher.last_name,
                    employeeNumber: teacher.employee_number,
                    email: teacher.teacher_email,
                    phoneNumber: teacher.teacher_phone,
                },

                school: school
                    ? {
                          id: school.id,
                          name: school.school_name,
                          code: school.school_code,
                      }
                    : null,

                academicPeriod,
                stats,
                classes,
                recentExams,
                activity,
            },
        });
    } catch (error) {
        console.error("Teacher dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load teacher dashboard.",
        });
    } finally {
        client.release();
    }
}

module.exports = {
    getTeacherDashboard,
};