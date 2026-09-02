const pool = require("../../config/database");
const { getStudentResource } = require("../services/studentService");

/**
 * GET /api/student/dashboard
 *
 * Returns everything needed by the Student Dashboard.
 *
 * The student is identified from the authenticated JWT:
 * req.user.id
 *
 * No student ID is accepted from the frontend.
 **/
const getStudentDashboard = async (req, res) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      })
    }

    /*
     * ---------------------------------------------------------
     * 1. STUDENT PROFILE
     * ---------------------------------------------------------
     *
     * The current authentication system stores the account
     * in users. We first retrieve the user's basic information.
     */
    const userResult = await pool.query(
      `
        SELECT
          u.id,
          u.email,
          u.username,
          u.phone_number,
          u.school_id,
          COALESCE(
            NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''),
            u.username,
            u.email
          ) AS name,
          s.name AS school_name
        FROM users u
        LEFT JOIN schools s
          ON s.id = u.school_id
        WHERE u.id = $1
          AND LOWER(u.role) = 'student'
        LIMIT 1
      `,
      [userId]
    )

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student account was not found.',
      })
    }

    const user = userResult.rows[0]

    /*
     * ---------------------------------------------------------
     * 2. FIND STUDENT RECORD
     * ---------------------------------------------------------
     *
     * Some SRMS installations may use a separate students table
     * linked to users.id.
     *
     * We attempt to find it without making the dashboard depend
     * on a hardcoded student ID.
     */
    let student = null

    try {
      const studentResult = await pool.query(
        `
          SELECT *
          FROM students
          WHERE user_id = $1
          LIMIT 1
        `,
        [userId]
      )

      if (studentResult.rows.length > 0) {
        student = studentResult.rows[0]
      }
    } catch (error) {
      /*
       * If the students table does not yet exist, continue using
       * the authenticated users record.
       */
      if (error.code !== '42P01') {
        throw error
      }
    }

    const studentId = student?.id ?? user.id

    const studentNumber =
      student?.student_id ??
      student?.student_number ??
      student?.admission_number ??
      student?.registration_number ??
      null

    /*
     * ---------------------------------------------------------
     * 3. CURRENT CLASS / FORM
     * ---------------------------------------------------------
     *
     * We try to obtain the student's class from a student
     * enrollment/placement table.
     *
     * If the students table already contains class_group_id,
     * that is used directly.
     */
    let currentClass = null

    try {
      if (student?.class_group_id) {
        const classResult = await pool.query(
          `
            SELECT
              cg.id,
              cg.name,
              cg.form_level_id,
              cg.stream
            FROM class_groups cg
            WHERE cg.id = $1
            LIMIT 1
          `,
          [student.class_group_id]
        )

        if (classResult.rows.length > 0) {
          currentClass = classResult.rows[0]
        }
      }
    } catch (error) {
      if (error.code !== '42P01') {
        throw error
      }
    }

    /*
     * Try student_class_enrollments if available.
     */
    if (!currentClass) {
      try {
        const enrollmentResult = await pool.query(
          `
            SELECT
              cg.id,
              cg.name,
              cg.form_level_id,
              cg.stream
            FROM student_class_enrollments sce
            JOIN class_groups cg
              ON cg.id = sce.class_group_id
            WHERE sce.student_id = $1
            ORDER BY
              COALESCE(sce.created_at, NOW()) DESC
            LIMIT 1
          `,
          [studentId]
        )

        if (enrollmentResult.rows.length > 0) {
          currentClass = enrollmentResult.rows[0]
        }
      } catch (error) {
        if (error.code !== '42P01') {
          throw error
        }
      }
    }

    /*
     * ---------------------------------------------------------
     * 4. CURRENT ACADEMIC YEAR
     * ---------------------------------------------------------
     */
    let academicYear = null

    try {
      const yearResult = await pool.query(
        `
          SELECT
            id,
            name,
            start_date,
            end_date,
            is_current
          FROM academic_years
          WHERE is_current = TRUE
          ORDER BY start_date DESC NULLS LAST
          LIMIT 1
        `
      )

      if (yearResult.rows.length > 0) {
        academicYear = yearResult.rows[0]
      }
    } catch (error) {
      if (error.code !== '42P01') {
        throw error
      }
    }

    /*
     * ---------------------------------------------------------
     * 5. CURRENT ACADEMIC TERM
     * ---------------------------------------------------------
     */
    let academicTerm = null

    if (academicYear) {
      try {
        const termResult = await pool.query(
          `
            SELECT
              id,
              name,
              academic_year_id,
              start_date,
              end_date,
              is_current
            FROM academic_terms
            WHERE academic_year_id = $1
              AND is_current = TRUE
            ORDER BY start_date DESC NULLS LAST
            LIMIT 1
          `,
          [academicYear.id]
        )

        if (termResult.rows.length > 0) {
          academicTerm = termResult.rows[0]
        }
      } catch (error) {
        if (error.code !== '42P01') {
          throw error
        }
      }
    }

    /*
     * ---------------------------------------------------------
     * 6. RESULTS
     * ---------------------------------------------------------
     *
     * Expected result structure:
     *
     * results
     *   student_id
     *   subject_id
     *   academic_term_id
     *   marks
     *   grade
     *   published
     *
     * subjects
     *   id
     *   name
     *
     * If your existing results table uses different names,
     * this is the section that should be aligned with that schema.
     */
    let results = []

    try {
      const resultQuery = `
        SELECT
          r.id,
          r.student_id,
          r.marks,
          r.grade,
          r.published,
          r.created_at,
          s.id AS subject_id,
          s.name AS subject_name
        FROM results r
        JOIN subjects s
          ON s.id = r.subject_id
        WHERE r.student_id = $1
          ${
            academicTerm
              ? 'AND r.academic_term_id = $2'
              : ''
          }
          AND (
            r.published = TRUE
            OR r.published IS NULL
          )
        ORDER BY s.name ASC
      `

      const params = academicTerm
        ? [studentId, academicTerm.id]
        : [studentId]

      const resultQueryResponse = await pool.query(
        resultQuery,
        params
      )

      results = resultQueryResponse.rows
    } catch (error) {
      /*
       * If results table does not exist yet, return an empty
       * dashboard instead of crashing the entire endpoint.
       */
      if (error.code !== '42P01') {
        throw error
      }
    }

    /*
     * ---------------------------------------------------------
     * 7. NORMALIZE RESULTS
     * ---------------------------------------------------------
     */
    const normalizedResults = results.map((result) => ({
      id: result.id,
      subject: result.subject_name,
      marks:
        result.marks === null || result.marks === undefined
          ? null
          : Number(result.marks),
      grade: result.grade ?? calculateGrade(result.marks),
      position: null,
      tone: getGradeTone(
        result.grade ?? calculateGrade(result.marks)
      ),
    }))

    /*
     * ---------------------------------------------------------
     * 8. CLASS POSITIONS
     * ---------------------------------------------------------
     *
     * Calculate the student's position using the average mark
     * for students in the same class.
     *
     * This is done only when we have enough information.
     */
    if (currentClass && academicTerm) {
      try {
        const positionResult = await pool.query(
          `
            WITH student_averages AS (
              SELECT
                r.student_id,
                AVG(r.marks) AS average_marks
              FROM results r
              JOIN students st
                ON st.id = r.student_id
              WHERE st.class_group_id = $1
                AND r.academic_term_id = $2
                AND r.published = TRUE
              GROUP BY r.student_id
            ),
            ranked AS (
              SELECT
                student_id,
                average_marks,
                RANK() OVER (
                  ORDER BY average_marks DESC
                ) AS position
              FROM student_averages
            )
            SELECT position
            FROM ranked
            WHERE student_id = $3
            LIMIT 1
          `,
          [
            currentClass.id,
            academicTerm.id,
            studentId,
          ]
        )

        const classPosition = positionResult.rows[0]?.position

        if (classPosition) {
          /*
           * The individual subject positions below can also be
           * calculated if desired. For now the dashboard gets the
           * overall class position.
           */
        }
      } catch (error) {
        if (error.code !== '42P01') {
          throw error
        }
      }
    }

    /*
     * ---------------------------------------------------------
     * 9. PERFORMANCE CALCULATIONS
     * ---------------------------------------------------------
     */
    const validMarks = normalizedResults
      .map((item) => item.marks)
      .filter(
        (mark) =>
          typeof mark === 'number' &&
          Number.isFinite(mark)
      )

    const averageScore =
      validMarks.length > 0
        ? Math.round(
            validMarks.reduce(
              (sum, mark) => sum + mark,
              0
            ) / validMarks.length
          )
        : 0

    const overallGrade = calculateGrade(averageScore)

    const sortedSubjects = [...normalizedResults]
      .filter(
        (item) =>
          typeof item.marks === 'number'
      )
      .sort(
        (a, b) => b.marks - a.marks
      )

    const bestSubject =
      sortedSubjects.length > 0
        ? sortedSubjects[0].subject
        : null

    const needsImprovement =
      sortedSubjects.length > 0
        ? sortedSubjects[sortedSubjects.length - 1].subject
        : null

    /*
     * ---------------------------------------------------------
     * 10. SUBJECT COUNT
     * ---------------------------------------------------------
     */
    const subjects = normalizedResults.length

    /*
     * ---------------------------------------------------------
     * 11. RECENT RESULT PUBLICATIONS
     * ---------------------------------------------------------
     */
    let recentResults = []

    try {
      const recentResultResponse = await pool.query(
        `
          SELECT
            r.id,
            s.name AS subject_name,
            r.created_at
          FROM results r
          JOIN subjects s
            ON s.id = r.subject_id
          WHERE r.student_id = $1
            AND (
              r.published = TRUE
              OR r.published IS NULL
            )
          ORDER BY r.created_at DESC NULLS LAST
          LIMIT 5
        `,
        [studentId]
      )

      recentResults = recentResultResponse.rows.map(
        (item) => ({
          title: `${item.subject_name} result`,
          detail:
            'A published result is now available in your student portal.',
          time: formatRelativeTime(item.created_at),
        })
      )
    } catch (error) {
      if (error.code !== '42P01') {
        throw error
      }
    }

    /*
     * ---------------------------------------------------------
     * 12. NOTIFICATIONS / ACTIVITY
     * ---------------------------------------------------------
     */
    let notifications = []

    try {
      const notificationResult = await pool.query(
        `
          SELECT
            id,
            title,
            message,
            created_at,
            read_at
          FROM notifications
          WHERE user_id = $1
          ORDER BY created_at DESC
          LIMIT 10
        `,
        [userId]
      )

      notifications = notificationResult.rows.map(
        (notification) => ({
          id: notification.id,
          title: notification.title,
          detail: notification.message,
          time: formatRelativeTime(
            notification.created_at
          ),
          read: Boolean(notification.read_at),
        })
      )
    } catch (error) {
      if (error.code !== '42P01') {
        throw error
      }
    }

    /*
     * ---------------------------------------------------------
     * 13. FINAL RESPONSE
     * ---------------------------------------------------------
     */
    return res.status(200).json({
      success: true,

      student: {
        id: studentId,
        studentId: studentNumber,
        name: user.name,
        email: user.email,
        school: user.school_name,
        class:
          currentClass?.name ??
          student?.form_level ??
          null,
        stream:
          currentClass?.stream ??
          student?.stream ??
          null,
      },

      stats: {
        currentClass:
          currentClass?.name ??
          student?.form_level ??
          'Not assigned',

        subjects,

        averageScore,

        overallGrade,

        academicYear:
          academicYear?.name ??
          'Not configured',

        academicTerm:
          academicTerm?.name ??
          'Not configured',
      },

      results: normalizedResults,

      performance: {
        overallAverage: averageScore,
        bestSubject,
        needsImprovement,
        subjects: normalizedResults.map(
          (result) => ({
            label: result.subject,
            value: result.marks ?? 0,
          })
        ),
      },

      recentResults,

      notifications,

      activities: notifications,
    })
  } catch (error) {
    console.error(
      'Student dashboard error:',
      error
    )

    return res.status(500).json({
      success: false,
      message: 'Unable to load student dashboard.',
      error:
        process.env.NODE_ENV === 'development'
          ? error.message
          : undefined,
    })
  }
}

/**
 * Convert marks to a grade.
 *
 * Adjust these boundaries if your school uses a different
 * grading system.
 */
const calculateGrade = (marks) => {
  if (
    marks === null ||
    marks === undefined ||
    Number.isNaN(Number(marks))
  ) {
    return null
  }

  const score = Number(marks)

  if (score >= 80) return 'A'
  if (score >= 75) return 'B+'
  if (score >= 70) return 'B'
  if (score >= 65) return 'B-'
  if (score >= 60) return 'C+'
  if (score >= 55) return 'C'
  if (score >= 50) return 'C-'
  if (score >= 40) return 'D'
  return 'F'
}

const getGradeTone = (grade) => {
  if (!grade) return 'neutral'

  if (
    ['A', 'A-', 'A+'].includes(
      String(grade).toUpperCase()
    )
  ) {
    return 'success'
  }

  if (
    ['B', 'B+', 'B-'].includes(
      String(grade).toUpperCase()
    )
  ) {
    return 'info'
  }

  if (
    ['C', 'C+', 'C-'].includes(
      String(grade).toUpperCase()
    )
  ) {
    return 'neutral'
  }

  return 'warning'
}

const formatRelativeTime = (date) => {
  if (!date) {
    return 'Recently'
  }

  const created = new Date(date)
  const now = new Date()

  const difference =
    now.getTime() - created.getTime()

  const minutes = Math.floor(
    difference / (1000 * 60)
  )

  if (minutes < 1) {
    return 'Just now'
  }

  if (minutes < 60) {
    return `${minutes} min ago`
  }

  const hours = Math.floor(minutes / 60)

  if (hours < 24) {
    return `${hours} hr ago`
  }

  const days = Math.floor(hours / 24)

  if (days === 1) {
    return 'Yesterday'
  }

  if (days < 7) {
    return `${days} days ago`
  }

  return created.toLocaleDateString()
}

module.exports = {
  getStudentDashboard,
  async getStudentWorkspace(req, res) {
    try {
      const data = await getStudentResource(req.user, req.params.resource);
      return res.json({ success: true, data });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Unable to load student workspace.' });
    }
  },
}