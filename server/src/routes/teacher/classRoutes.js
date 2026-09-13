const express = require("express");
const { getTeacherClasses } = require("../../controllers/teacher/classController");

const router = express.Router();

router.get("/", getTeacherClasses);

module.exports = router;
