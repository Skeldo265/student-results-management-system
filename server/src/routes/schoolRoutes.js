const express = require("express");
const {
    createSchool,
    getSchools,
} = require("../controllers/schoolController");

const router = express.Router();

router.post("/", createSchool);
router.get("/", getSchools);

module.exports = router;