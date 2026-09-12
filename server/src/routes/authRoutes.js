const express = require("express");

const {
    login,
    changePassword,
    register,
    setTeacherSchool,
    registerParent,
} = require("../controllers/authController");
const { getMe, updateMe } = require("../controllers/userController");

const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/login", login);
router.post("/change-password", requireAuth, changePassword);

router.post("/register", register);
router.post("/register/parent", registerParent);

router.post(
    "/teacher/school",
    requireAuth,
    setTeacherSchool
);

router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateMe);

module.exports = router;