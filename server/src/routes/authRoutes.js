const express = require("express");

const {
    login,
    register,
    setTeacherSchool,
} = require("../controllers/authController");

const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/login", login);

router.post("/register", register);

router.post(
    "/teacher/school",
    requireAuth,
    setTeacherSchool
);

module.exports = router;