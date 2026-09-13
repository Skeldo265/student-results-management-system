const express = require("express");
const {
    listTeacherNotifications,
    getTeacherNotification,
    markTeacherNotificationRead,
    markAllTeacherNotificationsRead,
} = require("../../controllers/teacher/notificationController");

const router = express.Router();

router.get("/", listTeacherNotifications);
router.patch("/read-all", markAllTeacherNotificationsRead);
router.get("/:notificationId", getTeacherNotification);
router.patch("/:notificationId/read", markTeacherNotificationRead);

module.exports = router;
