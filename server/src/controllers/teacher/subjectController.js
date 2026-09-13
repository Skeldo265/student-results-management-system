const { getAssignedSubjects } = require("../../services/teacher/subjectService");

async function getTeacherSubjects(req, res) {
    try {
        const subjects = await getAssignedSubjects(req.user);
        return res.json({ success: true, data: { subjects } });
    } catch (error) {
        console.error("Get teacher subjects error:", error);
        return res.status(500).json({ success: false, message: "Unable to load your assigned subjects." });
    }
}

module.exports = { getTeacherSubjects };
