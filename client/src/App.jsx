import { Navigate, Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from './store/useAppStore'
import { AppShell } from './layouts/AppShell'
import { AuthLayout } from './layouts/AuthLayout'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { TeacherDashboard } from './pages/teacher/TeacherDashboard'
import { StudentDashboard } from './pages/student/StudentDashboard'
import { ParentDashboard } from './pages/parent/ParentDashboard'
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
          <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/parent" element={<Navigate to="/parent/dashboard" replace />} />
          <Route path="/parent/dashboard" element={<ParentDashboard />} />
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
