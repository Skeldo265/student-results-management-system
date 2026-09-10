const pool = require("../../config/database");

function normalizeClassCode(value) {
    return String(value || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function normalizeCode(value) {
    return String(value || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

async function createAcademicYear(req, res) {
    const { yearLabel, startDate, endDate, isCurrent = false } = req.body;
    if (!yearLabel || !startDate || !endDate) {
        return res.status(400).json({ success: false, message: "Year label, start date, and end date are required." });
    }

    try {
        const result = await pool.query(
            `INSERT INTO academic_years (school_id, year_label, start_date, end_date, is_current)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, year_label, start_date, end_date, is_current, status`,
            [req.user.schoolId, String(yearLabel).trim(), startDate, endDate, Boolean(isCurrent)]
        );
        return res.status(201).json({ success: true, data: result.rows[0], message: "Academic year created successfully." });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ success: false, message: "That academic year already exists or is already current." });
        }
        if (error.code === "23514") {
            return res.status(400).json({ success: false, message: "End date must be after the start date." });
        }
        console.error("Create academic year error:", error);
        return res.status(500).json({ success: false, message: "Unable to create academic year." });
    }
}

async function createFormLevel(req, res) {
    const { formCode, formName, sortOrder = 0 } = req.body;
    if (!formName || !String(formName).trim()) {
        return res.status(400).json({ success: false, message: "Form name is required." });
    }

    try {
        const result = await pool.query(
            `INSERT INTO form_levels (school_id, form_code, form_name, sort_order)
             VALUES ($1, $2, $3, $4)
             RETURNING id, form_code, form_name, sort_order`,
            [req.user.schoolId, normalizeCode(formCode || formName), String(formName).trim(), Number(sortOrder)]
        );
        return res.status(201).json({ success: true, data: result.rows[0], message: "Form level created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That form code already exists." });
        console.error("Create form level error:", error);
        return res.status(500).json({ success: false, message: "Unable to create form level." });
    }
}

async function createStream(req, res) {
    const { streamCode, streamName } = req.body;
    if (!streamName || !String(streamName).trim()) {
        return res.status(400).json({ success: false, message: "Stream name is required." });
    }

    try {
        const result = await pool.query(
            `INSERT INTO streams (school_id, stream_code, stream_name)
             VALUES ($1, $2, $3)
             RETURNING id, stream_code, stream_name`,
            [req.user.schoolId, normalizeCode(streamCode || streamName), String(streamName).trim()]
        );
        return res.status(201).json({ success: true, data: result.rows[0], message: "Stream created successfully." });
    } catch (error) {
        if (error.code === "23505") return res.status(409).json({ success: false, message: "That stream code already exists." });
        console.error("Create stream error:", error);
        return res.status(500).json({ success: false, message: "Unable to create stream." });
    }
}

async function getClassManagementData(req, res) {
    try {
        const schoolId = req.user.schoolId;
        const [academicYears, formLevels, streams, classes] = await Promise.all([
            pool.query(
                `SELECT id, year_label, start_date, end_date, is_current, status
                 FROM academic_years
                 WHERE school_id = $1 AND deleted_at IS NULL
                 ORDER BY start_date DESC, year_label DESC`,
                [schoolId]
            ),
            pool.query(
                `SELECT id, form_code, form_name, sort_order
                 FROM form_levels
                 WHERE school_id = $1 AND deleted_at IS NULL
                 ORDER BY sort_order, form_name`,
                [schoolId]
            ),
            pool.query(
                `SELECT id, stream_code, stream_name
                 FROM streams
                 WHERE school_id = $1 AND deleted_at IS NULL AND is_active = TRUE
                 ORDER BY stream_name`,
                [schoolId]
            ),
            pool.query(
                `SELECT
                    cg.id,
                    cg.class_code,
                    cg.class_name,
                    cg.capacity,
                    cg.is_active,
                    cg.academic_year_id,
                    ay.year_label AS academic_year,
                    fl.id AS form_level_id,
                    fl.form_code,
                    fl.form_name,
                    s.id AS stream_id,
                    s.stream_name,
                    COUNT(DISTINCT CASE
                        WHEN sch.end_date IS NULL
                            AND sch.deleted_at IS NULL
                            AND st.deleted_at IS NULL
                            AND st.enrollment_status = 'active'
                        THEN sch.student_id
                    END)::INTEGER AS student_count
                 FROM class_groups cg
                 JOIN academic_years ay ON ay.id = cg.academic_year_id
                 JOIN form_levels fl ON fl.id = cg.form_level_id
                 LEFT JOIN streams s ON s.id = cg.stream_id
                 LEFT JOIN student_class_history sch ON sch.class_group_id = cg.id
                 LEFT JOIN students st ON st.id = sch.student_id
                 WHERE cg.school_id = $1 AND cg.deleted_at IS NULL
                 GROUP BY cg.id, ay.year_label, ay.start_date, fl.id, fl.sort_order, s.id
                 ORDER BY ay.start_date DESC, fl.sort_order, cg.class_name`,
                [schoolId]
            ),
        ]);

        return res.json({
            success: true,
            data: {
                hasAcademicYear: academicYears.rows.length > 0,
                academicYears: academicYears.rows,
                formLevels: formLevels.rows,
                streams: streams.rows,
                classes: classes.rows,
            },
        });
    } catch (error) {
        console.error("Get class management data error:", error);
        return res.status(500).json({ success: false, message: "Unable to load classes." });
    }
}

async function createClass(req, res) {
    const { academicYearId, formLevelId, streamId, className, classCode, capacity, isActive = true } = req.body;

    if (!academicYearId || !formLevelId || !className || !String(className).trim()) {
        return res.status(400).json({ success: false, message: "Academic year, form level, and class name are required." });
    }

    if (capacity !== undefined && capacity !== null && capacity !== "" && (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0)) {
        return res.status(400).json({ success: false, message: "Capacity must be a positive whole number." });
    }

    try {
        const result = await pool.query(
            `INSERT INTO class_groups
                (school_id, academic_year_id, form_level_id, stream_id, class_code, class_name, capacity, is_active)
             SELECT $1, ay.id, fl.id, $4, $5, $6, $7, $8
             FROM academic_years ay
             JOIN form_levels fl ON fl.id = $3 AND fl.school_id = $1 AND fl.deleted_at IS NULL
             WHERE ay.id = $2 AND ay.school_id = $1 AND ay.deleted_at IS NULL
             RETURNING id`,
            [
                req.user.schoolId,
                academicYearId,
                formLevelId,
                streamId || null,
                normalizeClassCode(classCode || className),
                String(className).trim(),
                capacity === "" || capacity === undefined ? null : capacity,
                Boolean(isActive),
            ]
        );

        if (!result.rows.length) {
            return res.status(400).json({ success: false, message: "Choose a valid academic year and form level." });
        }

        return res.status(201).json({ success: true, message: "Class created successfully.", id: result.rows[0].id });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ success: false, message: "A class with this code already exists for the school." });
        }
        console.error("Create class error:", error);
        return res.status(500).json({ success: false, message: "Unable to create class." });
    }
}

async function updateClass(req, res) {
    const { classId } = req.params;
    const { academicYearId, formLevelId, streamId, className, classCode, capacity, isActive } = req.body;

    if (!className || !String(className).trim() || !academicYearId || !formLevelId) {
        return res.status(400).json({ success: false, message: "Academic year, form level, and class name are required." });
    }

    if (capacity !== undefined && capacity !== null && capacity !== "" && (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0)) {
        return res.status(400).json({ success: false, message: "Capacity must be a positive whole number." });
    }

    try {
        const result = await pool.query(
            `UPDATE class_groups cg
             SET academic_year_id = $3, form_level_id = $4, stream_id = $5,
                 class_code = $6, class_name = $7, capacity = $8,
                 is_active = COALESCE($9, cg.is_active), updated_at = NOW()
             WHERE cg.id = $1 AND cg.school_id = $2 AND cg.deleted_at IS NULL
             RETURNING id`,
            [
                classId,
                req.user.schoolId,
                academicYearId,
                formLevelId,
                streamId || null,
                normalizeClassCode(classCode || className),
                String(className).trim(),
                capacity === "" || capacity === undefined ? null : capacity,
                isActive,
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({ success: false, message: "Class not found." });
        }

        return res.json({ success: true, message: "Class updated successfully." });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({ success: false, message: "A class with this code already exists for the school." });
        }
        console.error("Update class error:", error);
        return res.status(500).json({ success: false, message: "Unable to update class." });
    }
}

async function deactivateClass(req, res) {
    try {
        const result = await pool.query(
            `UPDATE class_groups
             SET is_active = FALSE, updated_at = NOW()
             WHERE id = $1 AND school_id = $2 AND deleted_at IS NULL
             RETURNING id`,
            [req.params.classId, req.user.schoolId]
        );

        if (!result.rows.length) {
            return res.status(404).json({ success: false, message: "Class not found." });
        }

        return res.json({ success: true, message: "Class deactivated successfully." });
    } catch (error) {
        console.error("Deactivate class error:", error);
        return res.status(500).json({ success: false, message: "Unable to deactivate class." });
    }
}

module.exports = {
    getClassManagementData,
    createAcademicYear,
    createFormLevel,
    createStream,
    createClass,
    updateClass,
    deactivateClass,
};