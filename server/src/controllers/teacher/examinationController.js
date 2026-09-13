const {
    getAssignedExaminations,
    getAssignedExamination,
    getMarkEntry,
} = require("../../services/teacher/examinationService");

async function listTeacherExaminations(req, res) {
    try {
        const examinations = await getAssignedExaminations(req.user);
        return res.json({ success: true, data: { examinations } });
    } catch (error) {
        console.error("List teacher examinations error:", error);
        return res.status(500).json({ success: false, message: "Unable to load your examinations." });
    }
}

async function getTeacherExamination(req, res) {
    try {
        const examinations = await getAssignedExamination(req.user, req.params.examId);
        if (!examinations.length) return res.status(404).json({ success: false, message: "Examination assignment not found." });
        return res.json({ success: true, data: { examination: examinations[0], assignments: examinations } });
    } catch (error) {
        console.error("Get teacher examination error:", error);
        return res.status(500).json({ success: false, message: "Unable to load examination details." });
    }
}

async function getTeacherMarkEntry(req, res) {
    try {
        const workspace = await getMarkEntry(req.user, req.params.examId, req.params.examSubjectId);
        if (!workspace) return res.status(404).json({ success: false, message: "Mark-entry assignment not found." });
        return res.json({ success: true, data: workspace });
    } catch (error) {
        console.error("Get teacher examination mark entry error:", error);
        return res.status(500).json({ success: false, message: "Unable to load mark-entry details." });
    }
}

module.exports = { listTeacherExaminations, getTeacherExamination, getTeacherMarkEntry };
