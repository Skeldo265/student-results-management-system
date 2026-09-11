import { Navigate, Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from './store/useAppStore'
import { AppShell } from './layouts/AppShell'
import { AuthLayout } from './layouts/AuthLayout'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { TeacherDashboard } from './pages/teacher/TeacherDashboard'
import { TeacherClasses } from './pages/teacher/TeacherClasses'
import { TeacherStudents } from './pages/teacher/TeacherStudents'
import { TeacherSubjects } from './pages/teacher/TeacherSubjects'
import { TeacherExaminations } from './pages/teacher/TeacherExaminations'
import { TeacherMarks } from './pages/teacher/TeacherMarks'
import { TeacherResults } from './pages/teacher/TeacherResults'
import { TeacherNotifications } from './pages/teacher/TeacherNotifications'
import { TeacherProfile } from './pages/teacher/TeacherProfile'
import { StudentDashboard } from './pages/student/StudentDashboard'
import { StudentResults } from './pages/student/StudentResults'
import { StudentPerformance } from './pages/student/StudentPerformance'
import { StudentExaminations } from './pages/student/StudentExaminations'
import { StudentNotifications } from './pages/student/StudentNotifications'
import { StudentProfile } from './pages/student/StudentProfile'
import { ParentDashboard } from './pages/parent/ParentDashboard'
import { ParentResults } from './pages/parent/ParentResults'
import { ParentPerformance } from './pages/parent/ParentPerformance'
import { ParentNotifications } from './pages/parent/ParentNotifications'
import { ParentProfile } from './pages/parent/ParentProfile'
import { AdminStudents } from './pages/admin/AdminStudents'
import { AdminTeachers } from './pages/admin/AdminTeachers'
import { AdminClasses } from './pages/admin/AdminClasses'
import { AdminSubjects } from './pages/admin/AdminSubjects'
import { AdminExaminations } from './pages/admin/AdminExaminations'
import { AdminMarks } from './pages/admin/AdminMarks'
import { AdminResults } from './pages/admin/AdminResults'
import { AdminNotifications } from './pages/admin/AdminNotifications'
import { AdminUsers } from './pages/admin/AdminUsers'
import { AdminSettings } from './pages/admin/AdminSettings'
import { ModulePage } from './pages/modules/ModulePage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { ChangePasswordPage } from './pages/auth/ChangePasswordPage'
import { NotFoundPage } from './pages/errors/NotFoundPage'
import { ForbiddenPage } from './pages/errors/ForbiddenPage'
import { LandingPage } from './pages/landing/LandingPage'
import { moduleRoutes } from './constants/moduleRoutes'
import { RequireAuth } from './routes/RequireAuth'

function DashboardRedirect() {
  const role = useAppStore((state) => state.user?.role)

  const dashboardPath = {
    admin: '/admin/dashboard',
    teacher: '/teacher/dashboard',
    student: '/student/dashboard',
    parent: '/parent/dashboard',
  }[role] ?? '/admin/dashboard'

  return <Navigate to={dashboardPath} replace />
}

function App() {
  const theme = useAppStore((state) => state.theme)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/auth/login" element={<Navigate to="/login" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/change-password" element={<ChangePasswordPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/teacher" element={<Navigate to="/teacher/dashboard" replace />} />
          <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
          <Route path="/teacher/classes" element={<TeacherClasses />} />
          <Route path="/teacher/students" element={<TeacherStudents />} />
          <Route path="/teacher/subjects" element={<TeacherSubjects />} />
          <Route path="/teacher/examinations" element={<TeacherExaminations />} />
          <Route path="/teacher/marks" element={<TeacherMarks />} />
          <Route path="/teacher/results" element={<TeacherResults />} />
          <Route path="/teacher/notifications" element={<TeacherNotifications />} />
          <Route path="/teacher/profile" element={<TeacherProfile />} />
          <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/results" element={<StudentResults />} />
          <Route path="/student/performance" element={<StudentPerformance />} />
          <Route path="/student/examinations" element={<StudentExaminations />} />
          <Route path="/student/notifications" element={<StudentNotifications />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/parent" element={<Navigate to="/parent/dashboard" replace />} />
          <Route path="/parent/dashboard" element={<ParentDashboard />} />
          <Route path="/parent/results" element={<ParentResults />} />
          <Route path="/parent/performance" element={<ParentPerformance />} />
          <Route path="/parent/notifications" element={<ParentNotifications />} />
          <Route path="/parent/profile" element={<ParentProfile />} />
          <Route path="/admin/students" element={<AdminStudents />} />
          <Route path="/admin/teachers" element={<AdminTeachers />} />
          <Route path="/admin/classes" element={<AdminClasses />} />
          <Route path="/admin/subjects" element={<AdminSubjects />} />
          <Route path="/admin/examinations" element={<AdminExaminations />} />
          <Route path="/admin/marks" element={<AdminMarks />} />
          <Route path="/admin/results" element={<AdminResults />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          {moduleRoutes.map((route) => (
            <Route key={route.path} path={`/${route.path}`} element={<ModulePage route={route} />} />
          ))}
          <Route path="/forbidden" element={<ForbiddenPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
