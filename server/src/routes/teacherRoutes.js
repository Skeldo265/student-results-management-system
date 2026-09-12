const express = require("express");
const { getTeacherDashboard, getTeacherWorkspace } = require("../controllers/teacherController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");
const { getTeacherMarkWorkspace, saveTeacherMarks } = require("../controllers/markEntryController");
const { getTeacherStudentSetup, createTeacherStudent } = require("../controllers/teacherStudentController");

const router = express.Router();
router.use(requireAuth);
router.use(requireRole("teacher"));
router.get("/marks/workspace", getTeacherMarkWorkspace);
router.put("/marks/:examSubjectId", saveTeacherMarks);
router.get("/dashboard", getTeacherDashboard);
router.get("/students/setup-options", getTeacherStudentSetup);
router.post("/students", createTeacherStudent);
router.get("/:resource", (req, res, next) => {
	if (!["classes", "students", "subjects", "examinations", "marks", "results", "notifications", "profile"].includes(req.params.resource)) {
		return res.status(404).json({ success: false, message: "Teacher resource not found." });
	}
	return getTeacherWorkspace(req, res, next);
});

module.exports = router;