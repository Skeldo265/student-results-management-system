import { useForm } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

export function ForgotPasswordPage() {
  const pushToast = useAppStore((state) => state.pushToast)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  async function onSubmit(values) {
    pushToast({ type: 'info', title: 'Reset link queued', description: `A reset link will be sent to ${values.email}.` })
  }

  return (
    <AuthFormShell
      title="Forgot password"
      subtitle="Request a secure password reset link for your staff account."
      primaryAction={<Button className="w-full" type="submit" form="forgot-password-form" disabled={isSubmitting}>Send reset link</Button>}
      helperText="Remembered your password?"
      helperLink={{ to: '/auth/login', label: 'Return to sign in' }}
    >
      <form id="forgot-password-form" className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Email address"
          type="email"
          placeholder="name@school.edu"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />
      </form>
    </AuthFormShell>
  )
}