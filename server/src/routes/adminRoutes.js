const express = require("express");
const { getAdminDashboard, getAdminWorkspace, releaseResult } = require("../controllers/adminController");
const {
	getClassManagementData,
	createAcademicYear,
	createFormLevel,
	createStream,
	createClass,
	updateClass,
	deactivateClass,
} = require("../controllers/classController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");
const { getSubjects, createSubject, getTeachers, createTeacher, getAssignmentOptions, createTeacherSubjectAssignment } = require("../controllers/setupController");

const router = express.Router();
router.use(requireAuth);
router.use(requireRole("admin"));
router.get("/dashboard", getAdminDashboard);
router.get("/classes", getClassManagementData);
router.post("/academic-years", createAcademicYear);
router.post("/form-levels", createFormLevel);
router.post("/streams", createStream);
router.get("/subjects", getSubjects);
router.post("/subjects", createSubject);
router.get("/teachers", getTeachers);
router.post("/teachers", createTeacher);
router.get("/assignment-options", getAssignmentOptions);
router.post("/teacher-assignments", createTeacherSubjectAssignment);
router.post("/classes", createClass);
router.patch("/classes/:classId", updateClass);
router.post("/classes/:classId/deactivate", deactivateClass);
router.post("/results/:resultSummaryId/release", releaseResult);
router.get("/:resource", (req, res, next) => {
	if (!["students", "teachers", "classes", "subjects", "examinations", "marks", "results", "notifications", "settings"].includes(req.params.resource)) {
		return res.status(404).json({ success: false, message: "Admin resource not found." });
	}
	return getAdminWorkspace(req, res, next);
});

module.exports = router;