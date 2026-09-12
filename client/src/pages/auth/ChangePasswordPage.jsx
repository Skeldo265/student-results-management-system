import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { http } from '../../api/http'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

const initialValues = {
  currentPassword: '',
  newPassword: '',
}

export function ChangePasswordPage() {
  const pushToast = useAppStore((state) => state.pushToast)
  const updateUser = useAppStore((state) => state.updateUser)
  const user = useAppStore((state) => state.user)
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(nextValues) {
    const nextErrors = {}

    if (!nextValues.currentPassword.trim()) {
      nextErrors.currentPassword = 'Current password is required'
    }

    if (!nextValues.newPassword.trim()) {
      nextErrors.newPassword = 'New password is required'
    } else if (nextValues.newPassword.length < 8) {
      nextErrors.newPassword = 'New password must be at least 8 characters'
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
    try {
      await http.post('/auth/change-password', values)
      updateUser({ mustChangePassword: false })
      pushToast({ type: 'success', title: 'Password updated', description: 'Your new password is ready to use.' })
      navigate(user?.role === 'teacher' ? '/teacher/dashboard' : '/dashboard', { replace: true })
    } catch (error) {
      setErrors({ form: error.response?.data?.message ?? 'Unable to change password.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthFormShell
      title="Change password"
      subtitle="Update the password for an authenticated school staff account."
      primaryAction={
        <Button className="w-full" type="submit" form="change-password-form" loading={isSubmitting}>
          Change password
        </Button>
      }
      helperText="Back to account access?"
      helperLink={{ to: '/login', label: 'Sign in' }}
    >
      <form id="change-password-form" className="space-y-4" onSubmit={onSubmit}>
        {errors.form ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errors.form}</p> : null}
        <Input label="Current password" type="password" name="currentPassword" placeholder="Current password" value={values.currentPassword} onChange={handleChange} error={errors.currentPassword} required />
        <Input label="New password" type="password" name="newPassword" placeholder="New password" value={values.newPassword} onChange={handleChange} error={errors.newPassword} required />
      </form>
    </AuthFormShell>
  )
}