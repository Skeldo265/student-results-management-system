const express = require("express");
const { getTeacherSubjects } = require("../../controllers/teacher/subjectController");

const router = express.Router();

router.get("/", getTeacherSubjects);

module.exports = router;
