const { getAdminDashboard } = require("./adminDashboardController");
const { getAdminResource } = require("../services/adminService");
const { releaseResultNotifications } = require("../services/resultDeliveryService");

async function getAdminWorkspace(req, res) {
    try {
        const data = await getAdminResource(req.user, req.params.resource);
        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load admin workspace." });
    }
}

module.exports = { getAdminDashboard, getAdminWorkspace };

async function releaseResult(req, res) {
    try {
        const data = await releaseResultNotifications({
            resultSummaryId: req.params.resultSummaryId,
            schoolId: req.user.schoolId,
            userId: req.user.id,
        });

        return res.status(201).json({ success: true, data });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message });
        }

        console.error("Result release failed:", error);
        return res.status(500).json({ success: false, message: "Unable to release result." });
    }
}

module.exports.releaseResult = releaseResult;