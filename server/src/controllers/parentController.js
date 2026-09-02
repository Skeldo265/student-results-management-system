const { getParentResource } = require("../services/parentService");

async function getParentWorkspace(req, res) {
    try {
        const data = await getParentResource(req.user, req.params.resource);
        return res.json({ success: true, data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load parent workspace." });
    }
}

async function getParentDashboard(req, res) {
    req.params.resource = "dashboard";
    return getParentWorkspace(req, res);
}

module.exports = { getParentDashboard, getParentWorkspace };