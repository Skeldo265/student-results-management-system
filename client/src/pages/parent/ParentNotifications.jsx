import { useEffect, useState } from 'react'
import { CheckCheck, Eye, RefreshCw } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

function formatDate(value) { return value ? new Date(value).toLocaleString() : '-' }

export function ParentNotifications() {
	const [notifications, setNotifications] = useState([])
	const [state, setState] = useState({ loading: true, error: '' })

	async function loadNotifications() {
		setState({ loading: true, error: '' })
		try {
			const response = await http.get('/parent/notifications')
			setNotifications(response.data?.data?.notifications ?? [])
			setState({ loading: false, error: '' })
		} catch (error) { setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load notifications.' }) }
	}

	useEffect(() => { loadNotifications() }, [])

	async function markRead(id) {
		try {
			await http.patch(`/parent/notifications/${id}/read`)
			setNotifications((current) => current.map((item) => item.id === id ? { ...item, delivery_status: 'read' } : item))
		} catch (error) { setState((current) => ({ ...current, error: error.response?.data?.message ?? 'Unable to mark notification as read.' })) }
	}

	const unread = notifications.filter((item) => item.delivery_status !== 'read').length
	if (state.loading) return <EmptyState title="Loading notifications" description="Retrieving school updates and result alerts." />
	if (state.error && !notifications.length) return <EmptyState title="Unable to load notifications" description={state.error} actionLabel="Try again" onAction={loadNotifications} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center sm:justify-between"><div><Badge tone="info">Parent portal</Badge><CardTitle className="mt-3 text-3xl">Notifications</CardTitle><CardDescription className="mt-2">School notices, result alerts, and updates for your linked children.</CardDescription></div><div className="flex gap-2"><Button variant="outline" onClick={loadNotifications}><RefreshCw className="h-4 w-4" /> Refresh</Button>{unread ? <Button variant="outline" onClick={() => Promise.all(notifications.filter((item) => item.delivery_status !== 'read').map((item) => markRead(item.id)))}><CheckCheck className="h-4 w-4" /> Mark read</Button> : null}</div></CardHeader></Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		{!notifications.length ? <EmptyState title="You don't have any notifications yet" description="School updates and result alerts will appear here." /> : <Card className="overflow-hidden p-0"><div className="divide-y divide-[var(--border)]">{notifications.map((notification) => <div key={notification.id} className={`flex flex-wrap items-center justify-between gap-4 p-5 ${notification.delivery_status === 'read' ? '' : 'bg-[var(--surface-muted)]'}`}><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{notification.title || 'School notification'}</h2><Badge tone={notification.delivery_status === 'read' ? 'neutral' : 'info'}>{notification.delivery_status === 'read' ? 'Read' : 'Unread'}</Badge></div><p className="mt-1 text-sm text-[var(--text-muted)]">{notification.message}</p><p className="mt-2 text-xs text-[var(--text-muted)]">{formatDate(notification.created_at)}</p></div><Button variant="outline" size="sm" onClick={() => markRead(notification.id)}><Eye className="h-4 w-4" /> Mark as read</Button></div>)}</div></Card>}
	</div>
}