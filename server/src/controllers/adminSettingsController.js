const settingsService = require("../services/settingsService");

async function getSettings(req, res) { try { return res.json({ success: true, data: await settingsService.getSettings(req.user.schoolId) }); } catch (error) { console.error("Get admin settings error:", error); return res.status(500).json({ success: false, message: "Unable to load settings." }); } }
async function save(req, res, method, message) { try { return res.json({ success: true, data: await method(req.user.schoolId, req.body), message }); } catch (error) { if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message }); console.error("Save admin settings error:", error); return res.status(500).json({ success: false, message: "Unable to save settings." }); } }
const updateSchool = (req, res) => save(req, res, settingsService.updateSchool, "School profile saved.");
const updateAcademic = (req, res) => save(req, res, settingsService.updateAcademic, "Academic settings saved.");
const updateResults = (req, res) => save(req, res, settingsService.updateResults, "Result settings saved.");
const updateNotifications = (req, res) => save(req, res, settingsService.updateNotifications, "Notification settings saved.");
const updateSecurity = (req, res) => save(req, res, settingsService.updateSecurity, "Security settings saved.");
const updateSystem = (req, res) => save(req, res, settingsService.updateSystem, "System settings saved.");
module.exports = { getSettings, updateSchool, updateAcademic, updateResults, updateNotifications, updateSecurity, updateSystem };