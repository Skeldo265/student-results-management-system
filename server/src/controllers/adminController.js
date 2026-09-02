const { getAdminDashboard } = require("./adminDashboardController");
const { getAdminResource } = require("../services/adminService");

async function getAdminWorkspace(req, res) {
    try {
        const data = await getAdminResource(req.user, req.params.resource);
        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load admin workspace." });
    }
}

module.exports = { getAdminDashboard, getAdminWorkspace };