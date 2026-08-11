import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

const initialValues = {
  fullName: '',
  email: '',
  role: 'teacher',
  password: '',
}

export function RegisterPage() {
  const navigate = useNavigate()
  const pushToast = useAppStore((state) => state.pushToast)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(nextValues) {
    const nextErrors = {}

    if (!nextValues.fullName.trim()) {
      nextErrors.fullName = 'Full name is required'
    }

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

    pushToast({
      type: 'success',
      title: 'Account setup ready',
      description: 'The registration form is ready for the next authentication stage.',
    })
    navigate('/login')
  }

  return (
    <AuthFormShell
      title="Create your SRMS account"
      subtitle="Set up a role-based school account for the future authentication experience."
      primaryAction={
        <Button className="w-full" type="submit" form="register-form" disabled={isSubmitting} loading={isSubmitting}>
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      }
      helperText="Already have an account?"
      helperLink={{ to: '/login', label: 'Sign in' }}
    >
      <form id="register-form" className="space-y-4" onSubmit={onSubmit}>
        <Input
          label="Full name"
          name="fullName"
          value={values.fullName}
          onChange={handleChange}
          placeholder="Enter Your Full Name"
          error={errors.fullName}
          required
        />
        <Input
          label="Email address"
          type="email"
          name="email"
          value={values.email}
          onChange={handleChange}
          placeholder="name@school.edu"
          error={errors.email}
          required
        />
        <Select
          label="Role"
          name="role"
          value={values.role}
          onChange={handleChange}
          options={[
            { value: 'administrator', label: 'Administrator' },
            { value: 'teacher', label: 'Teacher' },
            { value: 'student', label: 'Student' },
            { value: 'parent', label: 'Parent' },
          ]}
          placeholder="Select your role"
        />
        <Input
          label="Password"
          type="password"
          name="password"
          value={values.password}
          onChange={handleChange}
          placeholder="Create a secure password"
          error={errors.password}
          required
        />
      </form>
    </AuthFormShell>
  )
}
