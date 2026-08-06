import { useForm } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

export function ChangePasswordPage() {
  const pushToast = useAppStore((state) => state.pushToast)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm()

  async function onSubmit() {
    pushToast({ type: 'success', title: 'Password updated', description: 'Your password change was captured locally.' })
  }

  return (
    <AuthFormShell
      title="Change password"
      subtitle="Update the password for an authenticated school staff account."
      primaryAction={<Button className="w-full" type="submit" form="change-password-form" disabled={isSubmitting}>Change password</Button>}
      helperText="Back to account access?"
      helperLink={{ to: '/auth/login', label: 'Sign in' }}
    >
      <form id="change-password-form" className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Input label="Current password" type="password" placeholder="Current password" error={errors.currentPassword?.message} {...register('currentPassword', { required: 'Current password is required' })} />
        <Input label="New password" type="password" placeholder="New password" error={errors.newPassword?.message} {...register('newPassword', { required: 'New password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })} />
      </form>
    </AuthFormShell>
  )
}