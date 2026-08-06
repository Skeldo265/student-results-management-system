import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAppStore } from '../../store/useAppStore'
import { AuthFormShell } from './AuthFormShell'

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAppStore((state) => state.login)
  const pushToast = useAppStore((state) => state.pushToast)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { email: 'admin@bluecrest.edu', password: 'Password123!' },
  })

  async function onSubmit(values) {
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
        <Button className="w-full" type="submit" form="login-form" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      }
      helperText="Need help accessing your account?"
      helperLink={{ to: '/auth/forgot-password', label: 'Forgot password' }}
    >
      <form id="login-form" className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Email address"
          type="email"
          placeholder="admin@bluecrest.edu"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />
        <Input
          label="Password"
          type="password"
          placeholder="Your password"
          error={errors.password?.message}
          {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })}
        />
      </form>

      <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
        <Link to="/auth/change-password" className="font-medium text-[var(--brand-strong)] hover:underline">
          Change password
        </Link>
        <span>Admin / Teacher / Staff roles supported</span>
      </div>
    </AuthFormShell>
  )
}