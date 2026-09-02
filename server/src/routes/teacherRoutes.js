const express = require("express");
const { getTeacherDashboard, getTeacherWorkspace } = require("../controllers/teacherController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);
router.get("/dashboard", getTeacherDashboard);
router.get("/:resource", getTeacherWorkspace);

module.exports = router;