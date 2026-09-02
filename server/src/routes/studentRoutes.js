const express = require('express')

const {
  getStudentDashboard,
  getStudentWorkspace,
} = require('../controllers/studentController')

const { requireAuth } = require('../middleware/authMiddleware')

const router = express.Router()

/*
 * All student routes require authentication.
 */
router.use(requireAuth)

/*
 * GET /api/student/dashboard
 *
 * Returns the dashboard for the currently logged-in student.
 */
router.get(
  '/dashboard',
  getStudentDashboard
)

router.get(
  '/:resource',
  getStudentWorkspace
)

module.exports = router