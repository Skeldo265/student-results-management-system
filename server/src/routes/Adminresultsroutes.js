const express = require("express");

const {
    approveResult,
    releaseResult,
} = require("../controllers/adminResultController");

const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.patch("/results/:id/approve", requireAuth, approveResult);
router.patch("/results/:id/release", requireAuth, releaseResult);

module.exports = router;