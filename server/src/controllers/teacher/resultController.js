const { getAssignedResults, getAssignedResultDetails } = require("../../services/teacher/resultService");

async function listTeacherResults(req, res) {
    try {
        const results = await getAssignedResults(req.user);
        return res.json({ success: true, data: { results } });
    } catch (error) {
        console.error("List teacher results error:", error);
        return res.status(500).json({ success: false, message: "Unable to load your results." });
    }
}

async function getTeacherResult(req, res) {
    try {
        const result = await getAssignedResultDetails(req.user, req.params.resultId);
        if (!result) return res.status(404).json({ success: false, message: "Result assignment not found." });
        return res.json({ success: true, data: { result } });
    } catch (error) {
        console.error("Get teacher result error:", error);
        return res.status(500).json({ success: false, message: "Unable to load result details." });
    }
}

module.exports = { listTeacherResults, getTeacherResult };
