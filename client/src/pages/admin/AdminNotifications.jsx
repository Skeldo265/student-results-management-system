import { useEffect, useState } from 'react'
import { Eye, Plus, RefreshCw, RotateCcw, Send, X } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

const channels = ['sms', 'whatsapp', 'email']

function errorText(error, fallback) { return error.response?.data?.message ?? fallback }
function statusTone(status) { if (status === 'sent' || status === 'delivered') return 'success'; if (status === 'failed') return 'danger'; if (status === 'processing') return 'info'; return 'neutral' }
function formatDate(value) { return value ? new Date(value).toLocaleString() : '-' }

export function AdminNotifications() {
	 const [notifications, setNotifications] = useState([])
	 const [options, setOptions] = useState({ classes: [], students: [], teachers: [] })
	 const [state, setState] = useState({ loading: true, error: '', busy: '' })
	 const [filters, setFilters] = useState({ search: '', channel: '', status: '' })
	 const [composeOpen, setComposeOpen] = useState(false)
	 const [detail, setDetail] = useState(null)
	 const [form, setForm] = useState({ title: '', message: '', channels: ['sms'], recipientType: 'all', classGroupId: '', studentIds: [] })

	 async function loadNotifications() {
		 setState((current) => ({ ...current, loading: true, error: '' }))
		 const [listResponse, optionsResponse] = await Promise.allSettled([http.get('/admin/notifications'), http.get('/admin/notifications/options')])
		 const errors = []
		 if (listResponse.status === 'fulfilled') setNotifications(listResponse.value.data?.data?.notifications ?? [])
		 else errors.push(errorText(listResponse.reason, 'Unable to load notifications.'))
		 if (optionsResponse.status === 'fulfilled') setOptions(optionsResponse.value.data?.data ?? { classes: [], students: [] })
		 else errors.push(errorText(optionsResponse.reason, 'Unable to load recipient options.'))
		 setState({ loading: false, error: errors.join(' '), busy: '' })
	 }

	 useEffect(() => { loadNotifications() }, [])

	 function toggleChannel(channel) {
		 setForm((current) => ({ ...current, channels: current.channels.includes(channel) ? current.channels.filter((item) => item !== channel) : [...current.channels, channel] }))
	 }

	 async function submit(event) {
		 event.preventDefault()
		 setState((current) => ({ ...current, busy: 'create', error: '' }))
		 try {
			 await http.post('/admin/notifications', form)
			 setComposeOpen(false)
			 setForm({ title: '', message: '', channels: ['sms'], recipientType: 'all', classGroupId: '', studentIds: [] })
			 await loadNotifications()
		 } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to create notification.') })) }
	 }

	 async function openDetails(notification) {
		 setState((current) => ({ ...current, busy: `detail-${notification.id}` }))
		 try { const response = await http.get(`/admin/notifications/${notification.id}`); setDetail(response.data?.data?.notification) } catch (error) { setState((current) => ({ ...current, error: errorText(error, 'Unable to load notification details.') })) } finally { setState((current) => ({ ...current, busy: '' })) }
	 }

	 async function retry(notification) {
		 setState((current) => ({ ...current, busy: `retry-${notification.id}`, error: '' }))
		 try { await http.post(`/admin/notifications/${notification.id}/retry`); await loadNotifications() } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to retry notification.') })) }
	 }

	 const visibleNotifications = notifications.filter((notification) => {
		 const query = filters.search.toLowerCase()
		 return (!query || notification.title?.toLowerCase().includes(query) || notification.message_body?.toLowerCase().includes(query)) && (!filters.channel || notification.channel === filters.channel) && (!filters.status || notification.status === filters.status)
	 })

	 if (state.loading) return <EmptyState title="Loading notifications" description="Retrieving notification history from the server." />

	 return <div className="space-y-6">
		 <Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center"><div><Badge tone="info">Admin workspace</Badge><CardTitle className="mt-3 text-3xl">Notifications</CardTitle><CardDescription className="mt-2 max-w-2xl text-base">Compose school messages, queue delivery, and monitor each recipient outcome.</CardDescription></div><Button onClick={() => setComposeOpen(true)}><Plus className="h-4 w-4" /> New notification</Button></CardHeader></Card>
		 {state.error ? <div className="flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"><span>{state.error}</span><Button variant="outline" size="sm" onClick={loadNotifications}><RefreshCw className="h-4 w-4" /> Try again</Button></div> : null}
		 <Card className="p-4"><div className="grid gap-3 md:grid-cols-[1fr_180px_180px]"><input className="field" placeholder="Search notifications..." value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /><select className="field" value={filters.channel} onChange={(event) => setFilters({ ...filters, channel: event.target.value })}><option value="">All channels</option>{channels.map((channel) => <option key={channel} value={channel}>{channel}</option>)}</select><select className="field" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">All statuses</option>{['queued', 'processing', 'sent', 'failed', 'cancelled'].map((status) => <option key={status} value={status}>{status}</option>)}</select></div></Card>
		 {!notifications.length ? <EmptyState title="No notifications yet" description="Notifications sent by the system will appear here." actionLabel="Create notification" onAction={() => setComposeOpen(true)} icon={Send} /> : !visibleNotifications.length ? <EmptyState title="No matching notifications" description="Try changing the search or filters." /> : <Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Notification</th><th className="px-6 py-4">Channel</th><th className="px-6 py-4">Recipients</th><th className="px-6 py-4">Status</th><th className="px-6 py-4">Created</th><th className="px-6 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{visibleNotifications.map((notification) => <tr key={notification.id}><td className="px-6 py-4"><div className="font-semibold">{notification.title || 'Untitled notification'}</div><div className="max-w-sm truncate text-xs text-[var(--text-muted)]">{notification.message_body}</div></td><td className="px-6 py-4 capitalize">{notification.channel}</td><td className="px-6 py-4"><div>{notification.recipient_count}</div><div className="text-xs text-[var(--text-muted)]">{notification.sent_count} sent · {notification.failed_count} failed</div></td><td className="px-6 py-4"><Badge tone={statusTone(notification.status)}>{notification.status}</Badge></td><td className="px-6 py-4 text-[var(--text-muted)]">{formatDate(notification.created_at)}</td><td className="px-6 py-4"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" loading={state.busy === `detail-${notification.id}`} onClick={() => openDetails(notification)}><Eye className="h-4 w-4" /> Details</Button>{notification.failed_count > 0 ? <Button variant="outline" size="sm" loading={state.busy === `retry-${notification.id}`} onClick={() => retry(notification)}><RotateCcw className="h-4 w-4" /> Retry failed</Button> : null}</div></td></tr>)}</tbody></table></div></Card>}
		 {composeOpen ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"><CardHeader><div><CardTitle>New notification</CardTitle><CardDescription>Queue a school message for eligible guardians.</CardDescription></div><Button variant="ghost" size="sm" onClick={() => setComposeOpen(false)} aria-label="Close"><X className="h-4 w-4" /></Button></CardHeader><form className="space-y-4" onSubmit={submit}><label className="block text-sm font-semibold">Title<input className="field mt-2" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><label className="block text-sm font-semibold">Message<textarea className="field mt-2 min-h-32" required value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} /></label><fieldset><legend className="text-sm font-semibold">Channels</legend><div className="mt-2 flex flex-wrap gap-3">{channels.map((channel) => <label key={channel} className="flex items-center gap-2 text-sm capitalize"><input type="checkbox" checked={form.channels.includes(channel)} onChange={() => toggleChannel(channel)} />{channel}</label>)}</div></fieldset><label className="block text-sm font-semibold">Recipients<select className="field mt-2" value={form.recipientType} onChange={(event) => setForm({ ...form, recipientType: event.target.value })}><option value="all">All parents / guardians</option><option value="class">Specific class</option><option value="students">Selected students</option></select></label>{form.recipientType === 'class' ? <select className="field" required value={form.classGroupId} onChange={(event) => setForm({ ...form, classGroupId: event.target.value })}><option value="">Select class</option>{options.classes.map((item) => <option key={item.id} value={item.id}>{item.class_name}</option>)}</select> : null}{form.recipientType === 'students' ? <select className="field min-h-32" required multiple value={form.studentIds} onChange={(event) => setForm({ ...form, studentIds: [...event.target.selectedOptions].map((option) => option.value) })}>{options.students.map((item) => <option key={item.id} value={item.id}>{item.student_name}{item.class_name ? ` · ${item.class_name}` : ''}</option>)}</select> : null}<div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setComposeOpen(false)}>Cancel</Button><Button type="submit" loading={state.busy === 'create'}><Send className="h-4 w-4" /> Queue notification</Button></div></form></Card></div> : null}
		 {detail ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}><Card className="max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6" onClick={(event) => event.stopPropagation()}><CardHeader><div><CardTitle>{detail.title}</CardTitle><CardDescription>{detail.channel} · {formatDate(detail.created_at)}</CardDescription></div><Button variant="ghost" size="sm" onClick={() => setDetail(null)} aria-label="Close"><X className="h-4 w-4" /></Button></CardHeader><p className="whitespace-pre-wrap rounded-xl bg-[var(--surface-muted)] p-4 text-sm">{detail.message_body}</p><div className="divide-y divide-[var(--border)]">{detail.recipients.map((recipient) => <div key={recipient.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><div className="font-semibold">{recipient.student_name || recipient.recipient_name}</div><div className="text-xs text-[var(--text-muted)]">{recipient.recipient_name} · {recipient.recipient_address}</div></div><div className="flex items-center gap-3"><Badge tone={statusTone(recipient.delivery_status)}>{recipient.delivery_status}</Badge>{recipient.failure_reason ? <span className="text-xs text-red-700">{recipient.failure_reason}</span> : null}</div></div>)}</div></Card></div> : null}
	 </div>
 }