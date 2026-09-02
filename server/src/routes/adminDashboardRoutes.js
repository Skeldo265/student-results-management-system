const express = require("express");

const {
    getAdminDashboard,
} = require("../controllers/adminDashboardController");

const {
    requireAuth,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
    "/dashboard",
    requireAuth,
    getAdminDashboard
);

module.exports = router;