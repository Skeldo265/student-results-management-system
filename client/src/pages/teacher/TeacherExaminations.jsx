import { useEffect, useState } from 'react'
import { Eye, ClipboardCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

function statusTone(status) {
	return status === 'active' ? 'success' : status === 'locked' || status === 'published' ? 'neutral' : 'info'
}

function statusLabel(status) {
	return status === 'active' ? 'Open' : status.charAt(0).toUpperCase() + status.slice(1)
}

export function TeacherExaminations() {
	const navigate = useNavigate()
	const [examinations, setExaminations] = useState([])
	const [filters, setFilters] = useState({ search: '', year: '', term: '', status: '' })
	const [detail, setDetail] = useState(null)
	const [state, setState] = useState({ loading: true, error: '', detailLoading: false })

	async function loadExaminations() {
		try {
			const response = await http.get('/teacher/examinations')
			setExaminations(response.data?.data?.examinations ?? [])
			setState({ loading: false, error: '', detailLoading: false })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your examinations.', detailLoading: false })
		}
	}

	useEffect(() => { loadExaminations() }, [])

	async function openDetails(examination) {
		setState((current) => ({ ...current, detailLoading: true, error: '' }))
		try {
			const response = await http.get(`/teacher/examinations/${examination.id}`)
			setDetail(response.data?.data ?? null)
		} catch (error) {
			setState((current) => ({ ...current, error: error.response?.data?.message ?? 'Unable to load examination details.' }))
		} finally {
			setState((current) => ({ ...current, detailLoading: false }))
		}
	}

	const years = [...new Set(examinations.map((item) => item.academicYear))]
	const terms = [...new Set(examinations.map((item) => item.term))]
	const visible = examinations.filter((item) => {
		const query = filters.search.toLowerCase()
		return (!query || `${item.name} ${item.class.name} ${item.subject.name}`.toLowerCase().includes(query)) &&
			(!filters.year || item.academicYear === filters.year) &&
			(!filters.term || item.term === filters.term) &&
			(!filters.status || item.status === filters.status)
	})

	if (state.loading) return <EmptyState title="Loading examinations" description="Retrieving examinations assigned to you." />
	if (state.error && !examinations.length) return <EmptyState title="Unable to load examinations" description={state.error} actionLabel="Try again" onAction={loadExaminations} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0"><div><Badge tone="info">Teacher workspace</Badge><CardTitle className="mt-3 text-3xl">My Examinations</CardTitle><CardDescription className="mt-2">View only the examinations, classes, and subjects assigned to you by the administrator.</CardDescription></div></CardHeader></Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		<Card className="p-4"><div className="grid gap-3 md:grid-cols-[1fr_180px_160px_150px]"><input className="field" placeholder="Search examinations..." value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /><select className="field" aria-label="Academic year" value={filters.year} onChange={(event) => setFilters({ ...filters, year: event.target.value })}><option value="">All academic years</option>{years.map((year) => <option key={year} value={year}>{year}</option>)}</select><select className="field" aria-label="Term" value={filters.term} onChange={(event) => setFilters({ ...filters, term: event.target.value })}><option value="">All terms</option>{terms.map((term) => <option key={term} value={term}>{term}</option>)}</select><select className="field" aria-label="Status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">All statuses</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="active">Open</option><option value="locked">Closed</option><option value="published">Published</option></select></div></Card>
		{!visible.length ? <EmptyState title="No examinations available" description="You have no examination assignments yet. Please contact the administrator." /> : <Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Examination</th><th className="px-6 py-4">Academic year / term</th><th className="px-6 py-4">Class</th><th className="px-6 py-4">Subject</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{visible.map((item) => <tr key={item.examSubjectId}><td className="px-6 py-4 font-semibold">{item.name}<div className="text-xs font-normal text-[var(--text-muted)]">{item.code}</div></td><td className="px-6 py-4">{item.academicYear}<div className="text-xs text-[var(--text-muted)]">{item.term}</div></td><td className="px-6 py-4">{item.class.name}</td><td className="px-6 py-4">{item.subject.name}</td><td className="px-6 py-4"><Badge tone={statusTone(item.status)}>{statusLabel(item.status)}</Badge></td><td className="px-6 py-4 text-right"><Button variant="outline" size="sm" loading={state.detailLoading && detail?.examination?.id === item.id} onClick={() => openDetails(item)}><Eye className="h-4 w-4" /> View</Button></td></tr>)}</tbody></table></div></Card>}
		{detail ? <Card className="p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><CardTitle>{detail.examination.name}</CardTitle><CardDescription className="mt-1">{detail.examination.academicYear} · {detail.examination.term} · {detail.examination.class.name}</CardDescription></div><Badge tone={statusTone(detail.examination.status)}>{statusLabel(detail.examination.status)}</Badge></div><div className="mt-5 grid gap-4 sm:grid-cols-3"><div><p className="text-xs uppercase text-[var(--text-muted)]">Class</p><p className="mt-1 font-semibold">{detail.examination.class.name}</p></div><div><p className="text-xs uppercase text-[var(--text-muted)]">Subject</p><p className="mt-1 font-semibold">{detail.examination.subject.name}</p></div><div><p className="text-xs uppercase text-[var(--text-muted)]">Maximum marks</p><p className="mt-1 font-semibold">{detail.examination.maxMarks}</p></div></div><div className="mt-5 flex flex-wrap gap-3"><Button onClick={() => navigate('/teacher/marks')} disabled={detail.examination.status !== 'active'}><ClipboardCheck className="h-4 w-4" /> {detail.examination.status === 'active' ? 'Open mark entry' : 'Mark entry locked'}</Button></div></Card> : null}
	</div>
}