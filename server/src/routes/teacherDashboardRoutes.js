const express = require("express");

const {
    getTeacherDashboard,
} = require("../controllers/teacherDashboardController");

const {
    requireAuth,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
    "/dashboard",
    requireAuth,
    getTeacherDashboard
);

module.exports = router;