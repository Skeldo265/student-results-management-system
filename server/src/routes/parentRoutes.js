const express = require("express");
const { getParentDashboard, getParentWorkspace } = require("../controllers/parentController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);
router.get("/dashboard", getParentDashboard);
router.get("/:resource", getParentWorkspace);

module.exports = router;