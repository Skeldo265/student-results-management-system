const express = require("express");
const { listTeacherResults, getTeacherResult } = require("../../controllers/teacher/resultController");

const router = express.Router();

router.get("/", listTeacherResults);
router.get("/:resultId", getTeacherResult);

module.exports = router;
