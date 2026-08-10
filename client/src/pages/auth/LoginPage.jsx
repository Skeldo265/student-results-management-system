import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

const initialValues = {
  email: 'admin@bluecrest.edu',
  password: 'Password123!',
}

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAppStore((state) => state.login)
  const pushToast = useAppStore((state) => state.pushToast)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(nextValues) {
    const nextErrors = {}

    if (!nextValues.email.trim()) {
      nextErrors.email = 'Email is required'
    }

    if (!nextValues.password.trim()) {
      nextErrors.password = 'Password is required'
    } else if (nextValues.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters'
    }

    return nextErrors
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function onSubmit(event) {
    event.preventDefault()

    const nextErrors = validate(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length) {
      return
    }

    setIsSubmitting(true)

    await new Promise((resolve) => window.setTimeout(resolve, 400))
    setIsSubmitting(false)

    login({
      name: 'Dr. Amina Okafor',
      email: values.email,
      role: 'admin',
      schoolName: 'Bluecrest Secondary School',
    })

    pushToast({ type: 'success', title: 'Welcome back', description: 'You have been signed in successfully.' })
    navigate('/dashboard')
  }

  return (
    <AuthFormShell
      title="Sign in to SRMS"
      subtitle="Use your school-issued credentials to access academic, result, and notification workflows."
      primaryAction={
        <Button className="w-full" type="submit" form="login-form" loading={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      }
      helperText="Need help accessing your account?"
      helperLink={{ to: '/auth/forgot-password', label: 'Forgot password' }}
    >
      <form id="login-form" className="space-y-4" onSubmit={onSubmit}>
        <Input
          label="Email address"
          type="email"
          name="email"
          placeholder="admin@bluecrest.edu"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          required
        />
        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="Your password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          required
        />
      </form>

      <div className="flex items-center justify-between gap-3 text-sm text-[var(--text-muted)]">
        <Link to="/auth/change-password" className="font-medium text-[var(--brand-strong)] hover:underline">
          Change password
        </Link>
        <span className="text-right">Admin / Teacher / Staff roles supported</span>
      </div>
    </AuthFormShell>
  )
}