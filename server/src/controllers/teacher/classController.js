const { getAssignedClasses } = require("../../services/teacher/classService");

async function getTeacherClasses(req, res) {
    try {
        const classes = await getAssignedClasses(req.user);
        return res.json({ success: true, data: { classes } });
    } catch (error) {
        console.error("Get teacher classes error:", error);
        return res.status(500).json({ success: false, message: "Unable to load your assigned classes." });
    }
}

module.exports = { getTeacherClasses };
