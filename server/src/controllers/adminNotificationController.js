const notificationService = require("../services/notificationService");

async function listNotifications(req, res) {
    try { return res.json({ success: true, data: { notifications: await notificationService.listNotifications(req.user.schoolId) } }); }
    catch (error) { console.error("List admin notifications error:", error); return res.status(500).json({ success: false, message: "Unable to load notifications." }); }
}

async function getNotification(req, res) {
    try { const notification = await notificationService.getNotification(req.user.schoolId, req.params.notificationId); if (!notification) return res.status(404).json({ success: false, message: "Notification not found." }); return res.json({ success: true, data: { notification } }); }
    catch (error) { return res.status(500).json({ success: false, message: "Unable to load notification details." }); }
}

async function getNotificationOptions(req, res) {
    try { return res.json({ success: true, data: await notificationService.getOptions(req.user.schoolId) }); }
    catch (error) { return res.status(500).json({ success: false, message: "Unable to load notification options." }); }
}

async function createNotification(req, res) {
    try { const batches = await notificationService.createNotification({ schoolId: req.user.schoolId, userId: req.user.id, ...req.body }); return res.status(201).json({ success: true, data: { batches }, message: "Notification queued successfully." }); }
    catch (error) { if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message }); console.error("Create admin notification error:", error); return res.status(500).json({ success: false, message: "Unable to create notification." }); }
}

async function retryNotification(req, res) {
    try { const count = await notificationService.retryNotification(req.user.schoolId, req.params.notificationId); return res.json({ success: true, data: { count }, message: "Failed recipients queued for retry." }); }
    catch (error) { if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message }); return res.status(500).json({ success: false, message: "Unable to retry notification." }); }
}

module.exports = { listNotifications, getNotification, getNotificationOptions, createNotification, retryNotification };