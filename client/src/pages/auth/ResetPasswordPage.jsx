import { useForm } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

export function ResetPasswordPage() {
  const pushToast = useAppStore((state) => state.pushToast)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  async function onSubmit() {
    pushToast({ type: 'success', title: 'Password reset', description: 'The password reset flow has been captured locally.' })
  }

  return (
    <AuthFormShell
      title="Reset password"
      subtitle="Enter your token and a new password to complete the reset flow."
      primaryAction={<Button className="w-full" type="submit" form="reset-password-form" disabled={isSubmitting}>Reset password</Button>}
      helperText="Need a new link?"
      helperLink={{ to: '/auth/forgot-password', label: 'Request another reset link' }}
    >
      <form id="reset-password-form" className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Input label="Reset token" placeholder="Enter token from email" error={errors.token?.message} {...register('token', { required: 'Reset token is required' })} />
        <Input label="New password" type="password" placeholder="Create a new password" error={errors.password?.message} {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })} />
      </form>
    </AuthFormShell>
  )
}