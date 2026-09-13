const pool = require("../../config/database");

const channels = new Set(["email", "whatsapp", "sms"]);

function clean(value) {
    return typeof value === "string" ? value.trim() : "";
}

function addressFor(channel, guardian) {
    if (channel === "email") return guardian.email;
    if (channel === "whatsapp") return guardian.whatsapp_phone || guardian.primary_phone;
    return guardian.primary_phone;
}

async function listNotifications(schoolId) {
    const result = await pool.query(`
        SELECT nb.id, nb.message_subject AS title, nb.message_body, nb.channel, nb.campaign_type,
               nb.status, nb.created_at, nb.sent_at, COUNT(nr.id)::INTEGER AS recipient_count,
               COUNT(nr.id) FILTER (WHERE nr.delivery_status IN ('sent', 'delivered', 'read'))::INTEGER AS sent_count,
               COUNT(nr.id) FILTER (WHERE nr.delivery_status = 'failed')::INTEGER AS failed_count,
               COUNT(nr.id) FILTER (WHERE nr.delivery_status IN ('pending', 'queued'))::INTEGER AS pending_count
        FROM notification_batches nb
        LEFT JOIN notification_recipients nr ON nr.notification_batch_id = nb.id
        WHERE nb.school_id = $1 AND nb.deleted_at IS NULL
        GROUP BY nb.id
        ORDER BY nb.created_at DESC`, [schoolId]);
    return result.rows;
}

async function getNotification(schoolId, id) {
    const batch = (await pool.query(`SELECT id, message_subject AS title, message_body, channel, campaign_type, status, created_at, sent_at FROM notification_batches WHERE id = $1 AND school_id = $2 AND deleted_at IS NULL`, [id, schoolId])).rows[0];
    if (!batch) return null;
    const recipients = await pool.query(`SELECT nr.id, nr.recipient_name, nr.recipient_address, nr.channel, nr.delivery_status, nr.failure_reason, nr.retry_count, nr.sent_at, nr.delivered_at, CONCAT_WS(' ', s.first_name, s.last_name) AS student_name FROM notification_recipients nr LEFT JOIN students s ON s.id = nr.student_id WHERE nr.notification_batch_id = $1 ORDER BY nr.recipient_name`, [id]);
    return { ...batch, recipients: recipients.rows };
}

async function getOptions(schoolId) {
    const [classes, students, teachers] = await Promise.all([
        pool.query(`SELECT id, class_name FROM class_groups WHERE school_id = $1 AND is_active = TRUE AND deleted_at IS NULL ORDER BY class_name`, [schoolId]),
        pool.query(`SELECT s.id, CONCAT_WS(' ', s.first_name, s.middle_name, s.last_name) AS student_name, cg.class_name FROM students s LEFT JOIN student_class_history sch ON sch.student_id = s.id AND sch.end_date IS NULL AND sch.deleted_at IS NULL LEFT JOIN class_groups cg ON cg.id = sch.class_group_id WHERE s.school_id = $1 AND s.enrollment_status = 'active' AND s.deleted_at IS NULL ORDER BY s.last_name, s.first_name`, [schoolId]),
        pool.query(`SELECT id, CONCAT_WS(' ', first_name, middle_name, last_name) AS teacher_name, email, phone_number FROM teachers WHERE school_id = $1 AND employment_status = 'active' AND deleted_at IS NULL ORDER BY last_name, first_name`, [schoolId]),
    ]);
    return { classes: classes.rows, students: students.rows, teachers: teachers.rows };
}

async function createNotification({ schoolId, userId, title, message, channels: requestedChannels, recipientType, classGroupId, studentIds }) {
    const selectedChannels = [...new Set((requestedChannels || []).filter((channel) => channels.has(channel)))];
    if (!clean(title) || !clean(message) || !selectedChannels.length) throw Object.assign(new Error("Title, message, and at least one channel are required."), { statusCode: 400 });

    const params = [schoolId];
    if (recipientType === "teachers") {
        const teachers = (await pool.query(`SELECT id, CONCAT_WS(' ', first_name, middle_name, last_name) AS recipient_name, email, phone_number FROM teachers WHERE school_id = $1 AND employment_status = 'active' AND deleted_at IS NULL`, [schoolId])).rows;
        if (!teachers.length) throw Object.assign(new Error("No active teachers were found."), { statusCode: 400 });
        const client = await pool.connect();
        const batches = [];
        try {
            await client.query("BEGIN");
            for (const channel of selectedChannels) {
                const eligible = teachers.map((teacher) => ({ ...teacher, address: channel === "email" ? teacher.email : teacher.phone_number })).filter((teacher) => teacher.address);
                if (!eligible.length) continue;
                const batch = (await client.query(`INSERT INTO notification_batches (school_id, channel, campaign_type, message_subject, message_body, payload, status, created_by_user_id) VALUES ($1, $2, 'general', $3, $4, $5, 'queued', $6) RETURNING id`, [schoolId, channel, clean(title), clean(message), JSON.stringify({ recipientType }), userId])).rows[0];
                for (const teacher of eligible) await client.query(`INSERT INTO notification_recipients (notification_batch_id, teacher_id, recipient_name, recipient_address, channel, delivery_status) VALUES ($1, $2, $3, $4, $5, 'queued')`, [batch.id, teacher.id, teacher.recipient_name, teacher.address, channel]);
                batches.push({ id: batch.id, channel, recipientCount: eligible.length });
            }
            if (!batches.length) { await client.query("ROLLBACK"); throw Object.assign(new Error("No selected channel has a valid teacher contact address."), { statusCode: 400 }); }
            await client.query("COMMIT");
            return batches;
        } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
    }
    const filters = ["sg.school_id = $1", "sg.can_receive_general_notifications = TRUE", "g.is_active = TRUE", "g.deleted_at IS NULL", "s.deleted_at IS NULL"];
    if (recipientType === "class") {
        params.push(classGroupId);
        filters.push(`EXISTS (SELECT 1 FROM student_class_history sch WHERE sch.student_id = s.id AND sch.class_group_id = $${params.length} AND sch.end_date IS NULL AND sch.deleted_at IS NULL)`);
    } else if (recipientType === "students") {
        const validIds = Array.isArray(studentIds) ? studentIds.filter(Boolean) : [];
        if (!validIds.length) throw Object.assign(new Error("Select at least one student."), { statusCode: 400 });
        params.push(validIds);
        filters.push(`s.id = ANY($${params.length}::uuid[])`);
    } else if (recipientType !== "all") {
        throw Object.assign(new Error("Choose a valid recipient group."), { statusCode: 400 });
    }

    const guardians = (await pool.query(`SELECT DISTINCT ON (g.id) g.id AS guardian_id, s.id AS student_id, CONCAT_WS(' ', g.first_name, g.last_name) AS recipient_name, g.email, g.primary_phone, gp.preferred_channel FROM students s JOIN student_guardians sg ON sg.student_id = s.id JOIN guardians g ON g.id = sg.guardian_id LEFT JOIN guardian_notification_preferences gp ON gp.guardian_id = g.id WHERE ${filters.join(" AND ")} ORDER BY g.id, sg.is_primary_contact DESC`, params)).rows;
    if (!guardians.length) throw Object.assign(new Error("No eligible guardians were found for the selected recipients."), { statusCode: 400 });

    const client = await pool.connect();
    const batches = [];
    try {
        await client.query("BEGIN");
        for (const channel of selectedChannels) {
            const eligible = guardians.map((guardian) => ({ ...guardian, address: addressFor(channel, guardian) })).filter((guardian) => guardian.address);
            if (!eligible.length) continue;
            const batch = (await client.query(`INSERT INTO notification_batches (school_id, channel, campaign_type, message_subject, message_body, payload, status, created_by_user_id) VALUES ($1, $2, 'general', $3, $4, $5, 'queued', $6) RETURNING id`, [schoolId, channel, clean(title), clean(message), JSON.stringify({ recipientType }), userId])).rows[0];
            for (const guardian of eligible) await client.query(`INSERT INTO notification_recipients (notification_batch_id, guardian_id, student_id, recipient_name, recipient_address, channel, delivery_status) VALUES ($1, $2, $3, $4, $5, $6, 'queued')`, [batch.id, guardian.guardian_id, guardian.student_id, guardian.recipient_name, guardian.address, channel]);
            batches.push({ id: batch.id, channel, recipientCount: eligible.length });
        }
        if (!batches.length) {
            await client.query("ROLLBACK");
            throw Object.assign(new Error("No selected channel has a valid guardian contact address."), { statusCode: 400 });
        }
        await client.query("COMMIT");
        return batches;
    } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}

async function retryNotification(schoolId, id) {
    const result = await pool.query(`UPDATE notification_recipients nr SET delivery_status = 'queued', retry_count = retry_count + 1, failure_reason = NULL, updated_at = NOW() FROM notification_batches nb WHERE nr.notification_batch_id = nb.id AND nb.id = $1 AND nb.school_id = $2 AND nr.delivery_status = 'failed' RETURNING nr.id`, [id, schoolId]);
    if (!result.rows.length) throw Object.assign(new Error("No failed recipients are available for retry."), { statusCode: 400 });
    await pool.query(`UPDATE notification_batches SET status = 'queued', updated_at = NOW() WHERE id = $1 AND school_id = $2`, [id, schoolId]);
    return result.rows.length;
}

module.exports = { listNotifications, getNotification, getOptions, createNotification, retryNotification };