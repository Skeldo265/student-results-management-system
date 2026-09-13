const notificationService = require("../../services/teacher/notificationService");

async function listTeacherNotifications(req, res) {
    try {
        const notifications = await notificationService.listTeacherNotifications(req.user);
        return res.json({ success: true, data: { notifications } });
    } catch (error) {
        console.error("List teacher notifications error:", error);
        return res.status(500).json({ success: false, message: "Unable to load your notifications." });
    }
}

async function getTeacherNotification(req, res) {
    try {
        const notification = await notificationService.getTeacherNotification(req.user, req.params.notificationId);
        if (!notification) return res.status(404).json({ success: false, message: "Notification not found." });
        return res.json({ success: true, data: { notification } });
    } catch (error) {
        console.error("Get teacher notification error:", error);
        return res.status(500).json({ success: false, message: "Unable to load notification details." });
    }
}

async function markTeacherNotificationRead(req, res) {
    try {
        const updated = await notificationService.markTeacherNotificationRead(req.user, req.params.notificationId);
        if (!updated) return res.status(404).json({ success: false, message: "Notification not found." });
        return res.json({ success: true, message: "Notification marked as read." });
    } catch (error) {
        console.error("Mark teacher notification read error:", error);
        return res.status(500).json({ success: false, message: "Unable to update notification." });
    }
}

async function markAllTeacherNotificationsRead(req, res) {
    try {
        const count = await notificationService.markAllTeacherNotificationsRead(req.user);
        return res.json({ success: true, data: { count }, message: "Notifications marked as read." });
    } catch (error) {
        console.error("Mark all teacher notifications read error:", error);
        return res.status(500).json({ success: false, message: "Unable to update notifications." });
    }
}

module.exports = { listTeacherNotifications, getTeacherNotification, markTeacherNotificationRead, markAllTeacherNotificationsRead };
