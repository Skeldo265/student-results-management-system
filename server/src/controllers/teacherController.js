const { getTeacherDashboard } = require("./teacherDashboardController");
const { getTeacherResource } = require("../services/teacherService");

async function getTeacherWorkspace(req, res) {
    try {
        const data = await getTeacherResource(req.user, req.params.resource);
        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load teacher workspace." });
    }
}

module.exports = { getTeacherDashboard, getTeacherWorkspace };