const express = require("express");
const { getParentDashboard, getParentWorkspace, markParentNotificationRead } = require("../controllers/parentController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);
router.use(requireRole("parent"));
router.get("/dashboard", getParentDashboard);
router.patch("/notifications/:notificationId/read", markParentNotificationRead);
router.get("/:resource", (req, res, next) => {
	if (!["results", "performance", "notifications", "profile"].includes(req.params.resource)) {
		return res.status(404).json({ success: false, message: "Parent resource not found." });
	}
	return getParentWorkspace(req, res, next);
});

module.exports = router;