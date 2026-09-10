const express = require("express");

const {
    login,
    register,
    setTeacherSchool,
} = require("../controllers/authController");
const { getMe, updateMe } = require("../controllers/userController");

const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/login", login);

router.post("/register", register);

router.post(
    "/teacher/school",
    requireAuth,
    setTeacherSchool
);

router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateMe);

module.exports = router;