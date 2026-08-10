import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

const initialValues = {
  token: '',
  password: '',
}

export function ResetPasswordPage() {
  const pushToast = useAppStore((state) => state.pushToast)
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(nextValues) {
    const nextErrors = {}

    if (!nextValues.token.trim()) {
      nextErrors.token = 'Reset token is required'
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

    pushToast({ type: 'success', title: 'Password reset', description: 'The password reset flow has been captured locally.' })
  }

  return (
    <AuthFormShell
      title="Reset password"
      subtitle="Enter your token and a new password to complete the reset flow."
      primaryAction={
        <Button className="w-full" type="submit" form="reset-password-form" loading={isSubmitting}>
          Reset password
        </Button>
      }
      helperText="Need a new link?"
      helperLink={{ to: '/auth/forgot-password', label: 'Request another reset link' }}
    >
      <form id="reset-password-form" className="space-y-4" onSubmit={onSubmit}>
        <Input label="Reset token" name="token" placeholder="Enter token from email" value={values.token} onChange={handleChange} error={errors.token} required />
        <Input label="New password" type="password" name="password" placeholder="Create a new password" value={values.password} onChange={handleChange} error={errors.password} required />
      </form>
    </AuthFormShell>
  )
}