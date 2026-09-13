const { getParentResource } = require("../services/parentService");
const pool = require("../../config/database");

async function getParentWorkspace(req, res) {
    try {
        req.user.studentId = req.query.studentId || null;
        const data = await getParentResource(req.user, req.params.resource);
        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load parent workspace." });
    }
}

async function getParentDashboard(req, res) {
    req.params.resource = "dashboard";
    req.user.studentId = req.query.studentId || null;
    return getParentWorkspace(req, res);
}

async function markParentNotificationRead(req, res) {
    try {
        const result = await pool.query(`UPDATE notification_recipients nr SET delivery_status = 'read', updated_at = NOW() FROM guardians g, notification_batches nb WHERE nr.id = $1 AND nr.guardian_id = g.id AND nr.notification_batch_id = nb.id AND g.user_id = $2 AND g.school_id = $3 AND g.deleted_at IS NULL AND nb.school_id = $3 AND nb.deleted_at IS NULL RETURNING nr.id`, [req.params.notificationId, req.user.id, req.user.schoolId]);
        if (!result.rows.length) return res.status(404).json({ success: false, message: "Notification not found." });
        return res.json({ success: true, message: "Notification marked as read." });
    } catch (error) { return res.status(500).json({ success: false, message: "Unable to update notification." }); }
}

module.exports = { getParentDashboard, getParentWorkspace, markParentNotificationRead };