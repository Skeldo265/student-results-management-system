const express = require("express");
const {
    listTeacherExaminations,
    getTeacherExamination,
    getTeacherMarkEntry,
} = require("../../controllers/teacher/examinationController");

const router = express.Router();

router.get("/", listTeacherExaminations);
router.get("/:examId/mark-entry/:examSubjectId", getTeacherMarkEntry);
router.get("/:examId", getTeacherExamination);

module.exports = router;
