import { useEffect, useState } from 'react'
import { Eye, KeyRound, Pencil, Plus, RefreshCw, ShieldOff, UserCheck } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'

function errorText(error, fallback) { return error.response?.data?.message ?? fallback }
function roleTone(role) { return role === 'admin' ? 'info' : 'neutral' }
function statusTone(status) { return status === 'active' ? 'success' : 'danger' }
function formatDate(value) { return value ? new Date(value).toLocaleDateString() : '-' }

const initialForm = { fullName: '', email: '', role: 'teacher', password: '', status: 'active' }

export function AdminUsers() {
  const [users, setUsers] = useState([])
  const [state, setState] = useState({ loading: true, error: '', busy: '' })
  const [filters, setFilters] = useState({ search: '', role: '', status: '' })
  const [form, setForm] = useState(initialForm)
  const [formMode, setFormMode] = useState('create')
  const [formOpen, setFormOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [resetUser, setResetUser] = useState(null)
  const [newPassword, setNewPassword] = useState('')

  async function loadUsers() {
    setState((current) => ({ ...current, loading: true, error: '' }))
    try {
      const response = await http.get('/admin/users')
      setUsers(response.data?.data?.users ?? [])
      setState({ loading: false, error: '', busy: '' })
    } catch (error) {
      setState({ loading: false, error: errorText(error, 'Unable to load users.'), busy: '' })
    }
  }

  useEffect(() => { loadUsers() }, [])

  function openCreate() {
    setFormMode('create')
    setForm(initialForm)
    setFormOpen(true)
  }

  function openEdit(user) {
    setFormMode('edit')
    setForm({ id: user.id, fullName: user.name, email: user.email, role: user.role, password: '', status: user.account_status === 'active' ? 'active' : 'inactive' })
    setFormOpen(true)
  }

  async function submit(event) {
    event.preventDefault()
    setState((current) => ({ ...current, busy: 'form', error: '' }))
    try {
      if (formMode === 'create') await http.post('/admin/users', form)
      else await http.put(`/admin/users/${form.id}`, form)
      setFormOpen(false)
      await loadUsers()
    } catch (error) {
      setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to save user.') }))
    }
  }

  async function openDetails(user) {
    setState((current) => ({ ...current, busy: `detail-${user.id}` }))
    try {
      const response = await http.get(`/admin/users/${user.id}`)
      setDetail(response.data?.data?.user)
    } catch (error) {
      setState((current) => ({ ...current, error: errorText(error, 'Unable to load user details.') }))
    } finally {
      setState((current) => ({ ...current, busy: '' }))
    }
  }

  async function changeStatus(user) {
    const status = user.account_status === 'active' ? 'inactive' : 'active'
    setState((current) => ({ ...current, busy: `status-${user.id}`, error: '' }))
    try { await http.patch(`/admin/users/${user.id}/status`, { status }); await loadUsers() } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to update user status.') })) }
  }

  async function submitReset(event) {
    event.preventDefault()
    setState((current) => ({ ...current, busy: 'reset', error: '' }))
    try { await http.post(`/admin/users/${resetUser.id}/reset-password`, { password: newPassword }); setResetUser(null); setNewPassword(''); setState((current) => ({ ...current, busy: '' })) } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to reset password.') })) }
  }

  const visibleUsers = users.filter((user) => {
    const query = filters.search.toLowerCase()
    return (!query || user.name?.toLowerCase().includes(query) || user.email?.toLowerCase().includes(query)) && (!filters.role || user.role === filters.role) && (!filters.status || user.account_status === filters.status)
  })

  if (state.loading) return <EmptyState title="Loading users" description="Retrieving account records from the server." />

  return <div className="space-y-6">
    <Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center"><div><Badge tone="info">Admin workspace</Badge><CardTitle className="mt-3 text-3xl">Users</CardTitle><CardDescription className="mt-2 max-w-2xl text-base">Manage teacher accounts here. Administrator accounts are provisioned directly in the database.</CardDescription></div><Button onClick={openCreate}><Plus className="h-4 w-4" /> Add teacher</Button></CardHeader></Card>
    {state.error ? <div className="flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"><span>{state.error}</span><Button variant="outline" size="sm" onClick={loadUsers}><RefreshCw className="h-4 w-4" /> Try again</Button></div> : null}
    <Card className="p-4"><div className="grid gap-3 md:grid-cols-[1fr_180px_180px]"><input className="field" placeholder="Search users..." value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /><select className="field" value={filters.role} onChange={(event) => setFilters({ ...filters, role: event.target.value })}><option value="">All roles</option><option value="admin">Admin</option><option value="teacher">Teacher</option></select><select className="field" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Disabled</option></select></div></Card>
    {!users.length ? <EmptyState title="No users have been created yet" description="Create a teacher account here. Administrator accounts are provisioned directly in the database." actionLabel="Add teacher" onAction={openCreate} /> : !visibleUsers.length ? <EmptyState title="No matching users" description="Try changing the search or filters." /> : <Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Name</th><th className="px-6 py-4">Email</th><th className="px-6 py-4">Role</th><th className="px-6 py-4">Status</th><th className="px-6 py-4">Created</th><th className="px-6 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{visibleUsers.map((user) => <tr key={user.id}><td className="px-6 py-4 font-semibold">{user.name}</td><td className="px-6 py-4">{user.email}</td><td className="px-6 py-4"><Badge tone={roleTone(user.role)}>{user.role_name}</Badge></td><td className="px-6 py-4"><Badge tone={statusTone(user.account_status)}>{user.account_status === 'active' ? 'Active' : 'Disabled'}</Badge></td><td className="px-6 py-4 text-[var(--text-muted)]">{formatDate(user.created_at)}</td><td className="px-6 py-4"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" loading={state.busy === `detail-${user.id}`} onClick={() => openDetails(user)}><Eye className="h-4 w-4" /> Details</Button><Button variant="outline" size="sm" onClick={() => { setForm({ ...form, ...user, fullName: user.name, status: user.account_status }); setFormMode('edit'); setFormOpen(true) }}><Pencil className="h-4 w-4" /> Edit</Button><Button variant="outline" size="sm" loading={state.busy === `status-${user.id}`} onClick={() => changeStatus(user)}>{user.account_status === 'active' ? <ShieldOff className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}{user.account_status === 'active' ? 'Disable' : 'Activate'}</Button></div></td></tr>)}</tbody></table></div></Card>}

    <Modal open={formOpen} onClose={() => setFormOpen(false)} title={formMode === 'create' ? 'Add teacher' : 'Edit user'} description={formMode === 'create' ? 'Set an initial password for the teacher. They must change it on their first login.' : 'Teacher accounts are separate from student records and teacher assignments.'}><form className="space-y-4" onSubmit={submit}><label className="block text-sm font-semibold">Full name<input className="field mt-2" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label><label className="block text-sm font-semibold">Email<input className="field mt-2" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>{formMode === 'create' ? <input type="hidden" value="teacher" /> : null}{formMode === 'create' ? <label className="block text-sm font-semibold">Initial password<input className="field mt-2" type="password" minLength="8" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="new-password" /></label> : null}<label className="block text-sm font-semibold">Status<select className="field mt-2" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="active">Active</option><option value="inactive">Disabled</option></select></label><div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button><Button type="submit" loading={state.busy === 'form'}>{formMode === 'create' ? 'Create teacher' : 'Save changes'}</Button></div></form></Modal>
    <Modal open={Boolean(resetUser)} onClose={() => setResetUser(null)} title="Reset password" description={resetUser ? `Set a new password for ${resetUser.name}.` : ''}><form className="space-y-4" onSubmit={submitReset}><input className="field" type="password" minLength="8" required placeholder="New password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setResetUser(null)}>Cancel</Button><Button type="submit" loading={state.busy === 'reset'}><KeyRound className="h-4 w-4" /> Reset password</Button></div></form></Modal>
    <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.name ?? 'User details'} description={detail ? `${detail.email} · Created ${formatDate(detail.created_at)}` : ''}>{detail ? <div className="space-y-4"><div className="flex flex-wrap gap-2"><Badge tone={roleTone(detail.role)}>{detail.role_name}</Badge><Badge tone={statusTone(detail.account_status)}>{detail.account_status === 'active' ? 'Active' : 'Disabled'}</Badge></div>{detail.role === 'teacher' ? <div><h3 className="font-semibold">Teacher assignments</h3>{detail.assignments.length ? <div className="mt-2 divide-y divide-[var(--border)]">{detail.assignments.map((assignment) => <div className="py-2 text-sm" key={`${assignment.class_name}-${assignment.subject_name}`}>{assignment.class_name} · {assignment.subject_name}</div>)}</div> : <p className="mt-2 text-sm text-[var(--text-muted)]">No assignments have been added yet.</p>}</div> : null}<div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => { setDetail(null); openEdit(detail) }}><Pencil className="h-4 w-4" /> Edit user</Button><Button variant="outline" onClick={() => { setDetail(null); setResetUser(detail) }}><KeyRound className="h-4 w-4" /> Reset password</Button></div></div> : null}</Modal>
  </div>
}
