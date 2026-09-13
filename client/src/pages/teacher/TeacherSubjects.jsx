import { useEffect, useState } from 'react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

export function TeacherSubjects() {
	const [subjects, setSubjects] = useState([])
	const [state, setState] = useState({ loading: true, error: '' })

	async function requestSubjects() {
		try {
			const response = await http.get('/teacher/subjects')
			setSubjects(response.data?.data?.subjects ?? [])
			setState({ loading: false, error: '' })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your assigned subjects.' })
		}
	}

	async function loadSubjects() {
		setState({ loading: true, error: '' })
		await requestSubjects()
	}

	useEffect(() => {
		let isMounted = true

		http.get('/teacher/subjects')
			.then((response) => {
				if (isMounted) {
					setSubjects(response.data?.data?.subjects ?? [])
					setState({ loading: false, error: '' })
				}
			})
			.catch((error) => {
				if (isMounted) {
					setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your assigned subjects.' })
				}
			})

		return () => { isMounted = false }
	}, [])

	if (state.loading) return <EmptyState title="Loading your subjects" description="Retrieving the subjects assigned to you." />
	if (state.error) return <EmptyState title="Unable to load subjects" description={state.error} actionLabel="Try again" onAction={loadSubjects} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8">
			<CardHeader className="mb-0">
				<div>
					<Badge tone="info">Teacher workspace</Badge>
					<CardTitle className="mt-3 text-3xl">My Subjects</CardTitle>
					<CardDescription className="mt-2">Review the subjects and classes assigned to you by the administrator.</CardDescription>
				</div>
			</CardHeader>
		</Card>

		{!subjects.length ? <EmptyState title="No subjects assigned yet" description="Please contact the administrator." /> : <div className="grid gap-6 lg:grid-cols-2">{subjects.map((subject) => <Card className="p-6" key={subject.id}><CardTitle className="text-xl">{subject.subjectName}</CardTitle><CardDescription className="mt-1">{subject.subjectCode}</CardDescription><div className="mt-5 space-y-3">{subject.classes?.map((classItem) => <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4" key={`${classItem.id}-${classItem.academicYear}`}><p className="font-semibold">{classItem.className}</p><p className="mt-1 text-sm text-[var(--text-muted)]">{classItem.formName}{classItem.streamName ? ` · ${classItem.streamName}` : ''}</p><p className="mt-1 text-xs text-[var(--text-muted)]">{classItem.academicYear}</p></div>)}</div></Card>)}</div>}
	</div>
}