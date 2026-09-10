const express = require('express')

const {
  getStudentDashboard,
  getStudentWorkspace,
} = require('../controllers/studentController')

const { requireAuth, requireRole } = require('../middleware/authMiddleware')

const router = express.Router()

/*
 * All student routes require authentication.
 */
router.use(requireAuth)
router.use(requireRole('student'))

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
  (req, res, next) => {
    if (!['results', 'performance', 'examinations', 'notifications', 'profile'].includes(req.params.resource)) {
      return res.status(404).json({ success: false, message: 'Student resource not found.' })
    }
    return getStudentWorkspace(req, res, next)
  }
)

module.exports = router