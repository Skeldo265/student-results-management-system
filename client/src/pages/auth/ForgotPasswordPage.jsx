import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

export function ForgotPasswordPage() {
  const pushToast = useAppStore((state) => state.pushToast)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function onSubmit(event) {
    event.preventDefault()

    if (!email.trim()) {
      setError('Email is required')
      return
    }

    setIsSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 400))
    setIsSubmitting(false)

    pushToast({ type: 'info', title: 'Reset link queued', description: `A reset link will be sent to ${email}.` })
  }

  return (
    <AuthFormShell
      title="Forgot password"
      subtitle="Request a secure password reset link for your staff account."
      primaryAction={
        <Button className="w-full" type="submit" form="forgot-password-form" loading={isSubmitting}>
          Send reset link
        </Button>
      }
      helperText="Remembered your password?"
      helperLink={{ to: '/login', label: 'Return to sign in' }}
    >
      <form id="forgot-password-form" className="space-y-4" onSubmit={onSubmit}>
        <Input
          label="Email address"
          type="email"
          placeholder="name@school.edu"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (error) setError('')
          }}
          error={error}
          required
        />
      </form>
    </AuthFormShell>
  )
}