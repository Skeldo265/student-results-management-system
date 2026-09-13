import { useEffect, useState } from 'react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

export function TeacherClasses() {
	const [classes, setClasses] = useState([])
	const [state, setState] = useState({ loading: true, error: '' })

	async function requestClasses() {
		try {
			const response = await http.get('/teacher/classes')
			setClasses(response.data?.data?.classes ?? [])
			setState({ loading: false, error: '' })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your assigned classes.' })
		}
	}

	async function loadClasses() {
		setState({ loading: true, error: '' })
		await requestClasses()
	}

	useEffect(() => {
		let isMounted = true

		http.get('/teacher/classes')
			.then((response) => {
				if (isMounted) {
					setClasses(response.data?.data?.classes ?? [])
					setState({ loading: false, error: '' })
				}
			})
			.catch((error) => {
				if (isMounted) {
					setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your assigned classes.' })
				}
			})

		return () => { isMounted = false }
	}, [])

	if (state.loading) return <EmptyState title="Loading your classes" description="Retrieving the classes assigned to you." />
	if (state.error) return <EmptyState title="Unable to load classes" description={state.error} actionLabel="Try again" onAction={loadClasses} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8">
			<CardHeader className="mb-0">
				<div>
					<Badge tone="info">Teacher workspace</Badge>
					<CardTitle className="mt-3 text-3xl">My Classes</CardTitle>
					<CardDescription className="mt-2">View the classes assigned to you by the administrator.</CardDescription>
				</div>
			</CardHeader>
		</Card>

		{!classes.length ? <EmptyState title="You have not been assigned any classes yet" description="Your administrator will add your classes and they will appear here." /> : <Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Class code</th><th className="px-6 py-4">Class</th><th className="px-6 py-4">Form</th><th className="px-6 py-4">Stream</th><th className="px-6 py-4">Students</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{classes.map((item) => <tr key={item.id}><td className="px-6 py-4 font-semibold">{item.classCode}</td><td className="px-6 py-4">{item.className}</td><td className="px-6 py-4">{item.formName}</td><td className="px-6 py-4">{item.streamName || '-'}</td><td className="px-6 py-4">{item.studentCount}</td></tr>)}</tbody></table></div></Card>}
	</div>
}