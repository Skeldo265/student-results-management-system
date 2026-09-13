import { useEffect, useState } from 'react'
import { CheckCheck, Eye } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

function formatDate(value) { return value ? new Date(value).toLocaleString() : '-' }
function statusTone(status) { return status === 'read' ? 'neutral' : 'info' }

export function TeacherNotifications() {
	const [notifications, setNotifications] = useState([])
	const [detail, setDetail] = useState(null)
	const [state, setState] = useState({ loading: true, error: '', busy: '' })

	async function loadNotifications() {
		try {
			const response = await http.get('/teacher/notifications')
			setNotifications(response.data?.data?.notifications ?? [])
			setState({ loading: false, error: '', busy: '' })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your notifications.', busy: '' })
		}
	}

	useEffect(() => { loadNotifications() }, [])

	async function markRead(id) {
		try {
			await http.patch(`/teacher/notifications/${id}/read`)
			setNotifications((current) => current.map((item) => item.id === id ? { ...item, status: 'read', deliveryStatus: 'read' } : item))
		} catch (error) {
			setState((current) => ({ ...current, error: error.response?.data?.message ?? 'Unable to mark notification as read.' }))
		}
	}

	async function markAllRead() {
		setState((current) => ({ ...current, busy: 'read-all', error: '' }))
		try {
			await http.patch('/teacher/notifications/read-all')
			setNotifications((current) => current.map((item) => ({ ...item, status: 'read', deliveryStatus: 'read' })))
		} catch (error) {
			setState((current) => ({ ...current, error: error.response?.data?.message ?? 'Unable to mark notifications as read.' }))
		} finally {
			setState((current) => ({ ...current, busy: '' }))
		}
	}

	async function openDetails(notification) {
		setState((current) => ({ ...current, busy: `detail-${notification.id}`, error: '' }))
		try {
			const response = await http.get(`/teacher/notifications/${notification.id}`)
			setDetail(response.data?.data?.notification ?? null)
			if (notification.status !== 'read') await markRead(notification.id)
		} catch (error) {
			setState((current) => ({ ...current, error: error.response?.data?.message ?? 'Unable to load notification details.' }))
		} finally {
			setState((current) => ({ ...current, busy: '' }))
		}
	}

	if (state.loading) return <EmptyState title="Loading notifications" description="Retrieving updates from the school." />
	if (state.error && !notifications.length) return <EmptyState title="Unable to load notifications" description={state.error} actionLabel="Try again" onAction={loadNotifications} />

	const unread = notifications.filter((item) => item.status !== 'read').length

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center sm:justify-between"><div><Badge tone="info">Teacher workspace</Badge><CardTitle className="mt-3 text-3xl">Notifications</CardTitle><CardDescription className="mt-2">View examinations, mark-entry, assignment, and school updates sent to you.</CardDescription></div>{unread ? <Button variant="outline" loading={state.busy === 'read-all'} onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark all read</Button> : null}</CardHeader></Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		{!notifications.length ? <EmptyState title="You don't have any notifications yet" description="School updates and teacher assignments will appear here." /> : <Card className="overflow-hidden p-0"><div className="divide-y divide-[var(--border)]">{notifications.map((notification) => <div key={notification.id} className={`flex flex-wrap items-center justify-between gap-4 p-5 ${notification.status === 'read' ? '' : 'bg-[var(--surface-muted)]'}`}><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{notification.title}</h2><Badge tone={statusTone(notification.status)}>{notification.status}</Badge></div><p className="mt-1 max-w-3xl text-sm text-[var(--text-muted)]">{notification.message}</p><p className="mt-2 text-xs text-[var(--text-muted)]">{formatDate(notification.createdAt)}</p></div><Button variant="outline" size="sm" loading={state.busy === `detail-${notification.id}`} onClick={() => openDetails(notification)}><Eye className="h-4 w-4" /> View</Button></div>)}</div></Card>}
		{detail ? <Card className="p-6"><div className="flex items-start justify-between gap-4"><div><CardTitle>{detail.title}</CardTitle><CardDescription className="mt-1">{formatDate(detail.createdAt)}</CardDescription></div><Badge tone={statusTone(detail.status)}>{detail.status}</Badge></div><p className="mt-5 whitespace-pre-wrap rounded-xl bg-[var(--surface-muted)] p-4 text-sm leading-6">{detail.message}</p></Card> : null}
	</div>
}