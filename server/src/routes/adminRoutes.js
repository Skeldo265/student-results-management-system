const express = require("express");
const { getAdminDashboard, getAdminWorkspace } = require("../controllers/adminController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);
router.get("/dashboard", getAdminDashboard);
router.get("/:resource", getAdminWorkspace);

module.exports = router;