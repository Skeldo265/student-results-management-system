const pool = require("../../config/database");

const defaults = {
    results: { calculateAverages: true, calculateGrades: true, calculatePositions: true, calculateDivisions: false, showTeacherComments: true, requireApproval: true, notifyOnRelease: true, generatePrintSheets: true, grades: [] },
    notifications: { allowSms: true, allowWhatsapp: true, allowEmail: true, notifyResults: true, preferredChannel: "parent_preference" },
    security: { sessionTimeoutMinutes: 30, minimumPasswordLength: 8, requireUppercase: false, requireNumber: false, requireSpecial: false, lockAfterFailedLogins: true },
    system: { dateFormat: "DD/MM/YYYY", timeFormat: "24", paperSize: "A4", studentsPerPrintJob: "all", oneStudentPerPage: true },
};

function mergeDefaults(value, fallback) { return { ...fallback, ...(value || {}) }; }
function monthDate(value, fallback) {
    const raw = String(value || "").trim();
    const isoMonth = raw.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
    if (isoMonth) return `${isoMonth[1]}-${isoMonth[2]}-01`;

    const displayDate = raw.match(/^[A-Za-z]{3}\s+([A-Za-z]{3})-(\d{2})$/);
    if (displayDate) {
        const month = new Map([
            ["Jan", "01"], ["Feb", "02"], ["Mar", "03"], ["Apr", "04"],
            ["May", "05"], ["Jun", "06"], ["Jul", "07"], ["Aug", "08"],
            ["Sep", "09"], ["Oct", "10"], ["Nov", "11"], ["Dec", "12"],
        ]).get(displayDate[1]);
        const fallbackYear = String(fallback || "").slice(0, 4);
        if (month && /^\d{4}$/.test(fallbackYear)) return `${fallbackYear}-${month}-01`;
    }

    return fallback ? `${fallback}-01` : null;
}

// FIX: node-postgres returns DATE columns as native JS Date objects.
// String(dateObject) produces something like "Tue Sep 01 2026 00:00:00 GMT+0000 ...",
// so slicing the first 7 chars of that used to yield garbage like "Tue Sep"
// instead of "2026-09". That corrupted value then flowed into monthDate()'s
// fallback branch and produced invalid date strings such as "Tue Sep-01",
// which Postgres rejected with "invalid input syntax for type date".
function monthValue(value) {
    if (!value) return "";
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return "";
        return value.toISOString().slice(0, 7); // "YYYY-MM"
    }
    return String(value).slice(0, 7);
}

async function getSettings(schoolId) {
    const [schoolResult, settingsResult, yearsResult, termsResult, gradingResult] = await Promise.all([
        pool.query(`SELECT s.id, s.school_name, s.school_code, s.email, s.phone_number, s.website, sd.address_line1, sd.address_line2, sd.city, sd.district, sd.region, sd.logo_url FROM schools s LEFT JOIN school_details sd ON sd.school_id = s.id WHERE s.id = $1 AND s.deleted_at IS NULL`, [schoolId]),
        pool.query(`SELECT * FROM school_settings WHERE school_id = $1`, [schoolId]),
        pool.query(`SELECT id, year_label, start_date, end_date, is_current FROM academic_years WHERE school_id = $1 AND deleted_at IS NULL ORDER BY start_date DESC`, [schoolId]),
        pool.query(`SELECT at.id, at.academic_year_id, at.term_name, at.term_number, at.start_date, at.end_date, at.is_current FROM academic_terms at JOIN academic_years ay ON ay.id = at.academic_year_id WHERE ay.school_id = $1 AND at.deleted_at IS NULL ORDER BY ay.start_date DESC, at.term_number`, [schoolId]),
        pool.query(`SELECT gb.grade_letter, gb.min_score, gb.max_score, gb.grade_point, gb.descriptor FROM grading_scales gs JOIN grade_boundaries gb ON gb.grading_scale_id = gs.id WHERE gs.school_id = $1 AND gs.is_default = TRUE AND gs.is_active = TRUE AND gs.deleted_at IS NULL ORDER BY gb.min_score DESC`, [schoolId]),
    ]);
    const schoolRow = schoolResult.rows[0] || null;
    const school = schoolRow ? {
        schoolName: schoolRow.school_name || "",
        schoolCode: schoolRow.school_code || "",
        email: schoolRow.email || "",
        phone: schoolRow.phone_number || "",
        website: schoolRow.website || "",
        address: [schoolRow.address_line1, schoolRow.address_line2, schoolRow.city, schoolRow.district, schoolRow.region].filter(Boolean).join(", "),
        logoUrl: schoolRow.logo_url || "",
    } : null;
    const settings = settingsResult.rows[0] || null;
    const academic = settings ? { startDate: monthValue(settings.academic_year_start_date), endDate: monthValue(settings.academic_year_end_date), startMonth: settings.academic_year_start_month, endMonth: settings.academic_year_end_month, currentAcademicYearId: yearsResult.rows.find((year) => year.is_current)?.id || null, currentTermId: termsResult.rows.find((term) => term.is_current)?.id || null } : null;
    const resultConfig = mergeDefaults(settings?.academic_configuration?.results, defaults.results);
    resultConfig.grades = gradingResult.rows.length ? gradingResult.rows : resultConfig.grades;
    return { school, academic, results: settings ? resultConfig : null, notifications: settings ? mergeDefaults({ allowSms: settings.enable_result_sms, allowWhatsapp: settings.enable_result_whatsapp, allowEmail: settings.enable_result_email, ...settings.communication_configuration }, defaults.notifications) : null, security: settings ? mergeDefaults(settings.academic_configuration?.security, defaults.security) : null, system: settings ? mergeDefaults(settings.academic_configuration?.system, defaults.system) : null, options: { years: yearsResult.rows, terms: termsResult.rows } };
}

async function updateSchool(schoolId, input) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        await client.query(`UPDATE schools SET school_name = $1, school_code = $2, email = $3, phone_number = $4, website = $5, updated_at = NOW() WHERE id = $6 AND deleted_at IS NULL`, [input.schoolName?.trim(), input.schoolCode?.trim(), input.email?.trim() || null, input.phone?.trim() || null, input.website?.trim() || null, schoolId]);
        await client.query(`INSERT INTO school_details (school_id, address_line1, address_line2, city, district, region, logo_url) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (school_id) DO UPDATE SET address_line1 = EXCLUDED.address_line1, address_line2 = EXCLUDED.address_line2, city = EXCLUDED.city, district = EXCLUDED.district, region = EXCLUDED.region, logo_url = EXCLUDED.logo_url, updated_at = NOW()`, [schoolId, input.address?.trim() || null, input.addressLine2?.trim() || null, input.city?.trim() || null, input.district?.trim() || null, input.region?.trim() || null, input.logoUrl?.trim() || null]);
        await client.query("COMMIT");
    } catch (error) { await client.query("ROLLBACK"); if (error.code === "23505") throw Object.assign(new Error("School code is already in use."), { statusCode: 409 }); throw error; } finally { client.release(); }
    return getSettings(schoolId);
}

async function upsertSettings(schoolId, values) {
    const startDate = monthDate(values.startDate, "2026-01");
    const endDate = monthDate(values.endDate, "2026-12");
    const startMonth = Number(startDate.slice(5, 7));
    const endMonth = Number(endDate.slice(5, 7));
    await pool.query(`INSERT INTO school_settings (school_id, academic_year_start_month, academic_year_end_month, academic_year_start_date, academic_year_end_date, enable_positioning, enable_report_card_publishing, enable_result_sms, enable_result_email, enable_result_whatsapp, academic_configuration, communication_configuration) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (school_id) DO UPDATE SET academic_year_start_month = EXCLUDED.academic_year_start_month, academic_year_end_month = EXCLUDED.academic_year_end_month, academic_year_start_date = EXCLUDED.academic_year_start_date, academic_year_end_date = EXCLUDED.academic_year_end_date, enable_positioning = EXCLUDED.enable_positioning, enable_report_card_publishing = EXCLUDED.enable_report_card_publishing, enable_result_sms = EXCLUDED.enable_result_sms, enable_result_email = EXCLUDED.enable_result_email, enable_result_whatsapp = EXCLUDED.enable_result_whatsapp, academic_configuration = EXCLUDED.academic_configuration, communication_configuration = EXCLUDED.communication_configuration, updated_at = NOW()`, [schoolId, startMonth, endMonth, startDate, endDate, values.calculatePositions ?? true, values.generatePrintSheets ?? true, values.allowSms ?? true, values.allowEmail ?? true, values.allowWhatsapp ?? true, JSON.stringify(values.configuration || {}), JSON.stringify(values.communication || {})]);
}

async function updateAcademic(schoolId, input) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const schoolSettings = (await client.query("SELECT * FROM school_settings WHERE school_id = $1", [schoolId])).rows[0] || {};
        let academicYearId = input.currentAcademicYearId;
        const startDate = monthDate(input.startDate, monthValue(schoolSettings.academic_year_start_date) || "2026-01");
        const endDate = monthDate(input.endDate, monthValue(schoolSettings.academic_year_end_date) || "2026-12");
        if (!academicYearId && input.startDate && input.endDate) {
            const startYear = startDate.slice(0, 4);
            const endYear = endDate.slice(0, 4);
            const yearLabel = `${startYear}/${endYear}`;
            const yearResult = await client.query(`
                INSERT INTO academic_years (school_id, year_label, start_date, end_date, is_current)
                VALUES ($1, $2, $3, $4, TRUE)
                ON CONFLICT (school_id, year_label) DO UPDATE SET start_date = EXCLUDED.start_date, end_date = EXCLUDED.end_date, is_current = TRUE, updated_at = NOW()
                RETURNING id`, [schoolId, yearLabel, startDate, endDate]);
            academicYearId = yearResult.rows[0].id;
        }
        if (academicYearId) {
            await client.query("UPDATE academic_years SET is_current = FALSE WHERE school_id = $1 AND deleted_at IS NULL", [schoolId]);
            await client.query("UPDATE academic_years SET is_current = TRUE WHERE id = $1 AND school_id = $2 AND deleted_at IS NULL", [academicYearId, schoolId]);
        }
        if (input.currentTermId) {
            await client.query("UPDATE academic_terms SET is_current = FALSE WHERE academic_year_id IN (SELECT id FROM academic_years WHERE school_id = $1) AND deleted_at IS NULL", [schoolId]);
            await client.query("UPDATE academic_terms SET is_current = TRUE WHERE id = $1 AND academic_year_id IN (SELECT id FROM academic_years WHERE school_id = $2) AND deleted_at IS NULL", [input.currentTermId, schoolId]);
        }
        await client.query(`INSERT INTO school_settings (school_id, academic_year_start_month, academic_year_end_month, academic_year_start_date, academic_year_end_date, academic_configuration) VALUES ($1,EXTRACT(MONTH FROM $2::date),EXTRACT(MONTH FROM $3::date),$2,$3,$4) ON CONFLICT (school_id) DO UPDATE SET academic_year_start_month = EXCLUDED.academic_year_start_month, academic_year_end_month = EXCLUDED.academic_year_end_month, academic_year_start_date = EXCLUDED.academic_year_start_date, academic_year_end_date = EXCLUDED.academic_year_end_date, updated_at = NOW()`, [schoolId, startDate, endDate, JSON.stringify(schoolSettings.academic_configuration || {})]);
        await client.query("COMMIT");
    } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
    return getSettings(schoolId);
}

async function updateResults(schoolId, input) {
    const current = await getSettings(schoolId);
    const results = { ...(current.results || defaults.results), ...input };
    await upsertSettings(schoolId, { ...results, startDate: current.academic?.startDate, endDate: current.academic?.endDate, allowSms: current.notifications?.allowSms ?? true, allowEmail: current.notifications?.allowEmail ?? true, allowWhatsapp: current.notifications?.allowWhatsapp ?? true, configuration: { results, security: current.security || defaults.security, system: current.system || defaults.system }, communication: current.notifications || defaults.notifications });
    if (Array.isArray(input.grades) && input.grades.length) {
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            let scale = (await client.query("SELECT id FROM grading_scales WHERE school_id = $1 AND is_default = TRUE AND deleted_at IS NULL LIMIT 1", [schoolId])).rows[0];
            if (!scale) scale = (await client.query("INSERT INTO grading_scales (school_id, scale_code, scale_name, is_default) VALUES ($1, 'DEFAULT', 'Default grading scale', TRUE) RETURNING id", [schoolId])).rows[0];
            await client.query("DELETE FROM grade_boundaries WHERE grading_scale_id = $1", [scale.id]);
            for (const [index, grade] of input.grades.entries()) await client.query("INSERT INTO grade_boundaries (grading_scale_id, grade_letter, grade_point, min_score, max_score, sort_order) VALUES ($1,$2,$3,$4,$5,$6)", [scale.id, grade.grade_letter, Number(grade.grade_point), Number(grade.min_score), Number(grade.max_score), index + 1]);
            await client.query("COMMIT");
        } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
    }
    return getSettings(schoolId);
}
async function updateNotifications(schoolId, input) { const current = await getSettings(schoolId); await upsertSettings(schoolId, { ...input, startDate: current.academic?.startDate, endDate: current.academic?.endDate, calculatePositions: current.results?.calculatePositions ?? true, generatePrintSheets: current.results?.generatePrintSheets ?? true, configuration: { results: current.results || defaults.results, security: current.security || defaults.security, system: current.system || defaults.system }, communication: input }); return getSettings(schoolId); }
async function updateSecurity(schoolId, input) { const current = await getSettings(schoolId); await upsertSettings(schoolId, { ...current.notifications || defaults.notifications, startDate: current.academic?.startDate, endDate: current.academic?.endDate, configuration: { results: current.results || defaults.results, security: input, system: current.system || defaults.system }, communication: current.notifications || defaults.notifications }); return getSettings(schoolId); }
async function updateSystem(schoolId, input) { const current = await getSettings(schoolId); await upsertSettings(schoolId, { ...current.notifications || defaults.notifications, startDate: current.academic?.startDate, endDate: current.academic?.endDate, configuration: { results: current.results || defaults.results, security: current.security || defaults.security, system: input }, communication: current.notifications || defaults.notifications }); return getSettings(schoolId); }

module.exports = { getSettings, updateSchool, updateAcademic, updateResults, updateNotifications, updateSecurity, updateSystem };