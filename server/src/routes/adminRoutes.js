const express = require("express");
const { getAdminDashboard, getAdminWorkspace, releaseResult } = require("../controllers/adminController");
const {
	getClassManagementData,
	createAcademicYear,
	createFormLevel,
	createStream,
	createClass,
	updateClass,
	deactivateClass,
} = require("../controllers/classController");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");
const { getSubjects, createSubject, getTeachers, createTeacher, getAssignmentOptions, createTeacherSubjectAssignment } = require("../controllers/setupController");
const { getStudentSetupOptions, listStudents, getStudent, createStudent, updateStudent, getTeacherStudentPermissions, updateTeacherStudentPermissions } = require("../controllers/adminStudentController");
const { getExaminationSetupOptions, listExaminations, createTerm, createExamType, createExamination, getExamination, addExamSubject, updateExaminationStatus } = require("../controllers/adminExaminationController");
const { getAdminMarkProgress, reopenMarks } = require("../controllers/markEntryController");
const { listResults, calculateResults, getResultDetails, setResultStatus, approveAndReleaseAll, printResults } = require("../controllers/adminResultController");
const { listNotifications, getNotification, getNotificationOptions, createNotification, retryNotification } = require("../controllers/adminNotificationController");
const { listUsers, getUser, createUser, updateUser, updateUserStatus, resetPassword } = require("../controllers/adminUserController");
const { getSettings, updateSchool, updateAcademic, updateResults, updateNotifications, updateSecurity, updateSystem } = require("../controllers/adminSettingsController");

const router = express.Router();
router.use(requireAuth);
router.use(requireRole("admin"));
router.get("/dashboard", getAdminDashboard);
router.get("/classes", getClassManagementData);
router.post("/academic-years", createAcademicYear);
router.post("/form-levels", createFormLevel);
router.post("/streams", createStream);
router.get("/subjects", getSubjects);
router.post("/subjects", createSubject);
router.get("/teachers", getTeachers);
router.post("/teachers", createTeacher);
router.get("/assignment-options", getAssignmentOptions);
router.post("/teacher-assignments", createTeacherSubjectAssignment);
router.get("/students/setup-options", getStudentSetupOptions);
router.get("/students/teacher-permissions", getTeacherStudentPermissions);
router.put("/students/teacher-permissions", updateTeacherStudentPermissions);
router.get("/students/:studentId", getStudent);
router.put("/students/:studentId", updateStudent);
router.get("/students", listStudents);
router.post("/students", createStudent);
router.get("/examinations/setup-options", getExaminationSetupOptions);
router.get("/examinations/:examId", getExamination);
router.get("/examinations", listExaminations);
router.post("/examinations/terms", createTerm);
router.post("/examinations/types", createExamType);
router.post("/examinations", createExamination);
router.post("/examinations/:examId/subjects", addExamSubject);
router.patch("/examinations/:examId/status", updateExaminationStatus);
router.get("/examinations/:examId/mark-progress", getAdminMarkProgress);
router.patch("/examinations/mark-submissions/:submissionId/reopen", reopenMarks);
router.get("/results/print", printResults);
router.post("/results/bulk-release/:examId", approveAndReleaseAll);
router.get("/results/:resultId", getResultDetails);
router.get("/results", listResults);
router.post("/results/calculate/:examId", calculateResults);
router.patch("/results/:resultId/status", setResultStatus);
router.post("/classes", createClass);
router.patch("/classes/:classId", updateClass);
router.post("/classes/:classId/deactivate", deactivateClass);
router.post("/results/:resultSummaryId/release", releaseResult);
router.get("/users/:userId", getUser);
router.get("/users", listUsers);
router.post("/users", createUser);
router.put("/users/:userId", updateUser);
router.patch("/users/:userId/status", updateUserStatus);
router.post("/users/:userId/reset-password", resetPassword);
router.get("/settings", getSettings);
router.put("/settings/school", updateSchool);
router.put("/settings/academic", updateAcademic);
router.put("/settings/results", updateResults);
router.put("/settings/notifications", updateNotifications);
router.put("/settings/security", updateSecurity);
router.put("/settings/system", updateSystem);
router.get("/notifications/options", getNotificationOptions);
router.get("/notifications/:notificationId", getNotification);
router.get("/notifications", listNotifications);
router.post("/notifications", createNotification);
router.post("/notifications/:notificationId/retry", retryNotification);
router.get("/:resource", (req, res, next) => {
	if (!["students", "teachers", "classes", "subjects", "examinations", "marks", "results", "notifications", "settings"].includes(req.params.resource)) {
		return res.status(404).json({ success: false, message: "Admin resource not found." });
	}
	return getAdminWorkspace(req, res, next);
});

module.exports = router;