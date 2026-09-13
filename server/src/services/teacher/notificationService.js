const pool = require("../../../config/database");

function mapNotification(row) {
    return {
        id: row.recipient_id,
        batchId: row.batch_id,
        title: row.title || "School notification",
        message: row.message_body,
        channel: row.channel,
        type: row.campaign_type,
        status: row.delivery_status === "read" ? "read" : "unread",
        deliveryStatus: row.delivery_status,
        createdAt: row.created_at,
        sentAt: row.sent_at,
    };
}

async function listTeacherNotifications(user) {
    const result = await pool.query(
        `SELECT nr.id AS recipient_id, nb.id AS batch_id, nb.message_subject AS title,
                nb.message_body, nb.channel, nb.campaign_type, nb.created_at, nb.sent_at,
                nr.delivery_status
         FROM notification_recipients nr
         INNER JOIN notification_batches nb ON nb.id = nr.notification_batch_id
         INNER JOIN teachers t ON t.id = nr.teacher_id
         WHERE t.user_id = $1 AND t.school_id = $2 AND t.deleted_at IS NULL
           AND nb.school_id = $2 AND nb.deleted_at IS NULL
         ORDER BY nb.created_at DESC, nr.created_at DESC`,
        [user.id, user.schoolId]
    );
    return result.rows.map(mapNotification);
}

async function getTeacherNotification(user, notificationId) {
    const result = await pool.query(
        `SELECT nr.id AS recipient_id, nb.id AS batch_id, nb.message_subject AS title,
                nb.message_body, nb.channel, nb.campaign_type, nb.created_at, nb.sent_at,
                nr.delivery_status
         FROM notification_recipients nr
         INNER JOIN notification_batches nb ON nb.id = nr.notification_batch_id
         INNER JOIN teachers t ON t.id = nr.teacher_id
         WHERE nr.id = $1 AND t.user_id = $2 AND t.school_id = $3
           AND t.deleted_at IS NULL AND nb.school_id = $3 AND nb.deleted_at IS NULL`,
        [notificationId, user.id, user.schoolId]
    );
    return result.rows[0] ? mapNotification(result.rows[0]) : null;
}

async function markTeacherNotificationRead(user, notificationId) {
    const result = await pool.query(
        `UPDATE notification_recipients nr
         SET delivery_status = 'read', updated_at = NOW()
         FROM teachers t, notification_batches nb
         WHERE nr.id = $1 AND nr.teacher_id = t.id AND nr.notification_batch_id = nb.id
           AND t.user_id = $2 AND t.school_id = $3 AND t.deleted_at IS NULL
           AND nb.school_id = $3 AND nb.deleted_at IS NULL
         RETURNING nr.id`,
        [notificationId, user.id, user.schoolId]
    );
    return Boolean(result.rows.length);
}

async function markAllTeacherNotificationsRead(user) {
    const result = await pool.query(
        `UPDATE notification_recipients nr
         SET delivery_status = 'read', updated_at = NOW()
         FROM teachers t, notification_batches nb
         WHERE nr.teacher_id = t.id AND nr.notification_batch_id = nb.id
           AND t.user_id = $1 AND t.school_id = $2 AND t.deleted_at IS NULL
           AND nb.school_id = $2 AND nb.deleted_at IS NULL
           AND nr.delivery_status <> 'read'`,
        [user.id, user.schoolId]
    );
    return result.rowCount;
}

module.exports = { listTeacherNotifications, getTeacherNotification, markTeacherNotificationRead, markAllTeacherNotificationsRead };
