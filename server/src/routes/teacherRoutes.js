const express = require("express");
const { getTeacherDashboard, getTeacherWorkspace } = require("../controllers/teacherController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);
router.use(requireRole("teacher"));
router.get("/dashboard", getTeacherDashboard);
router.get("/:resource", (req, res, next) => {
	if (!["classes", "students", "subjects", "examinations", "marks", "results", "notifications", "profile"].includes(req.params.resource)) {
		return res.status(404).json({ success: false, message: "Teacher resource not found." });
	}
	return getTeacherWorkspace(req, res, next);
});

module.exports = router;