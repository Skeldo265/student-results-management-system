import { Eye, EyeOff, LogIn, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { getDashboardPathForRole, loginUser } from '../../services/authService'
import { AuthFormShell } from './AuthFormShell'

const initialValues = {
  identifier: '',
  password: '',
  rememberMe: true,
}

export function LoginPage() {
  const navigate = useNavigate()
  const pushToast = useAppStore((state) => state.pushToast)
  const login = useAppStore((state) => state.login)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  function validate(nextValues) {
    const nextErrors = {}

    if (!nextValues.identifier.trim()) {
      nextErrors.identifier = 'Email or username is required'
    }

    if (!nextValues.password.trim()) {
      nextErrors.password = 'Password is required'
    }

    return nextErrors
  }

  function handleChange(event) {
    const { name, type, value, checked } = event.target
    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setFormError('')
  }

  async function onSubmit(event) {
    event.preventDefault()

    const nextErrors = validate(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length) {
      return
    }

    setIsSubmitting(true)
    setFormError('')

    try {
      const response = await loginUser({
        email: values.identifier.trim(),
        password: values.password,
      })

      if (!response?.token || !response?.user) {
        throw new Error('Authentication service returned an unexpected response.')
      }

      login({
        token: response.token,
        user: response.user,
        rememberMe: values.rememberMe,
      })

      pushToast({ type: 'success', title: 'Welcome back', description: 'You have been signed in successfully.' })
      navigate(getDashboardPathForRole(response.user.role), { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to sign in right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isFormInvalid = !values.identifier.trim() || !values.password.trim()
  const passwordInputType = showPassword ? 'text' : 'password'

  return (
    <AuthFormShell
      title="Welcome Back"
      subtitle="Sign in to access your account."
      primaryAction={
        <Button className="w-full" type="submit" form="login-form" loading={isSubmitting} disabled={isSubmitting || isFormInvalid}>
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>
      }
    >
      {formError ? (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{formError}</p>
        </div>
      ) : null}

      <form id="login-form" className="space-y-4" onSubmit={onSubmit}>
        <Input
          label="Email or username"
          type="text"
          name="identifier"
          placeholder="name@school.edu or username"
          value={values.identifier}
          onChange={handleChange}
          error={errors.identifier}
          required
          autoComplete="username"
        />

        <Input
          label="Password"
          type={passwordInputType}
          name="password"
          placeholder="Enter your password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          required
          autoComplete="current-password"
          suffix={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-xl p-0 text-[var(--text-muted)] hover:text-[var(--text)]"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-3 text-sm text-[var(--text)]">
            <input
              type="checkbox"
              name="rememberMe"
              checked={values.rememberMe}
              onChange={handleChange}
              className="h-4 w-4 rounded border-[var(--border)] text-[var(--brand)] focus:ring-[var(--brand-soft)]"
            />
            Remember me
          </label>

          <Link to="/forgot-password" className="text-sm font-medium text-[var(--brand-strong)] hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button className="w-full" type="submit" loading={isSubmitting} disabled={isSubmitting || isFormInvalid}>
          {isSubmitting ? 'Signing In...' : 'Sign In'}
        </Button>
      </form>

      <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3 text-sm text-[var(--text-muted)]">
        <LogIn className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-strong)]" />
        <span>Administrators, teachers, students, and parents can use the same sign-in entry point.</span>
      </div>
    </AuthFormShell>
  )
}