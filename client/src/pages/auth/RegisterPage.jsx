import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { AuthFormShell } from './AuthFormShell'
import { ShieldAlert } from 'lucide-react'
import { registerParent } from '../../services/authService'

export function RegisterPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ studentId: '', fullName: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await registerParent(values)
      navigate('/login')
    } catch (requestError) { setError(requestError.message) } finally { setSaving(false) }
  }

  return (
    <AuthFormShell
      title="Parent portal registration"
      subtitle="Use the Student ID already issued by the school. Your guardian details must already be linked to that student record."
      helperText="Already have an account?"
      helperLink={{ to: '/login', label: 'Sign in' }}
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Students do not create accounts. Parents use this portal only to view their linked child records and published results.</p>
        </div>
        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
        <Input label="Student ID / admission number" required value={values.studentId} onChange={(event) => setValues({ ...values, studentId: event.target.value })} />
        <Input label="Guardian full name" required value={values.fullName} onChange={(event) => setValues({ ...values, fullName: event.target.value })} />
        <Input label="Email address" type="email" required value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} />
        <Input label="Phone number" value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} />
        <Input label="Password" type="password" minLength="8" required value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} />
        <Button className="w-full" type="submit" loading={saving}>Create parent portal account</Button>
      </form>
    </AuthFormShell>
  )
}
