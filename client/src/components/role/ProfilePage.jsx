import { useEffect, useState } from 'react'
import { http } from '../../api/http'
import { useAppStore } from '../../store/useAppStore'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../ui/Card'
import { Input } from '../ui/Input'

export function ProfilePage({ role }) {
  const currentUser = useAppStore((state) => state.user)
  const updateUser = useAppStore((state) => state.updateUser)
  const [values, setValues] = useState({ fullName: '', email: '', username: '', phoneNumber: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    http.get('/auth/me').then((response) => {
      if (!active) return
      const user = response.data?.user || {}
      setValues({ fullName: user.name || '', email: user.email || '', username: user.username || '', phoneNumber: user.phoneNumber || '' })
      updateUser(user)
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || 'Unable to load your profile.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [updateUser])

  function handleChange(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setMessage('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const response = await http.patch('/auth/me', values)
      updateUser(response.data.user)
      setMessage(response.data.message || 'Profile updated successfully.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update your profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <CardHeader>
          <div>
            <Badge tone="info">{role} profile</Badge>
            <CardTitle className="mt-3 text-3xl">My Profile</CardTitle>
            <CardDescription className="mt-2">Update your account details from the portal.</CardDescription>
          </div>
        </CardHeader>
        {loading ? <p className="text-sm text-[var(--text-muted)]">Loading your profile...</p> : null}
        {!loading ? (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <Input label="Full name" name="fullName" value={values.fullName} onChange={handleChange} required />
            <Input label="Email" type="email" name="email" value={values.email} onChange={handleChange} required />
            <Input label="Username" name="username" value={values.username} onChange={handleChange} />
            <Input label="Phone number" name="phoneNumber" value={values.phoneNumber} onChange={handleChange} />
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <Button type="submit" loading={saving} disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
              {message ? <span className="text-sm text-emerald-700">{message}</span> : null}
              {error ? <span className="text-sm text-[var(--danger)]">{error}</span> : null}
            </div>
          </form>
        ) : null}
      </Card>
      {currentUser?.role ? <p className="text-xs text-[var(--text-muted)]">Signed in as {currentUser.role}.</p> : null}
    </div>
  )
}