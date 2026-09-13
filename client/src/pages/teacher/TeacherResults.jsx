import { useEffect, useState } from 'react'
import { Eye } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

function statusTone(status) {
	return status === 'Released' || status === 'Approved' ? 'success' : status === 'Under Review' ? 'warning' : 'info'
}

export function TeacherResults() {
	const [results, setResults] = useState([])
	const [detail, setDetail] = useState(null)
	const [filters, setFilters] = useState({ search: '', year: '', term: '', examination: '', className: '' })
	const [state, setState] = useState({ loading: true, error: '', detailLoading: false })

	async function loadResults() {
		try {
			const response = await http.get('/teacher/results')
			setResults(response.data?.data?.results ?? [])
			setState({ loading: false, error: '', detailLoading: false })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your results.', detailLoading: false })
		}
	}

	useEffect(() => { loadResults() }, [])

	async function openDetail(result) {
		setState((current) => ({ ...current, detailLoading: true, error: '' }))
		try {
			const response = await http.get(`/teacher/results/${result.id}`)
			setDetail(response.data?.data?.result ?? null)
		} catch (error) {
			setState((current) => ({ ...current, error: error.response?.data?.message ?? 'Unable to load result details.' }))
		} finally {
			setState((current) => ({ ...current, detailLoading: false }))
		}
	}

	const years = [...new Set(results.map((item) => item.academicYear))]
	const terms = [...new Set(results.map((item) => item.term))]
	const examinations = [...new Set(results.map((item) => item.examination.name))]
	const classes = [...new Set(results.map((item) => item.class.name))]
	const visible = results.filter((item) => {
		const query = filters.search.toLowerCase()
		return (!query || `${item.examination.name} ${item.class.name} ${item.subject.name}`.toLowerCase().includes(query)) &&
			(!filters.year || item.academicYear === filters.year) && (!filters.term || item.term === filters.term) &&
			(!filters.examination || item.examination.name === filters.examination) && (!filters.className || item.class.name === filters.className)
	})

	if (state.loading) return <EmptyState title="Loading results" description="Retrieving results generated from your submitted marks." />
	if (state.error && !results.length) return <EmptyState title="Unable to load results" description={state.error} actionLabel="Try again" onAction={loadResults} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0"><div><Badge tone="info">Teacher workspace</Badge><CardTitle className="mt-3 text-3xl">My Results</CardTitle><CardDescription className="mt-2">View results connected to your teaching assignments. Administrative approval and release remain restricted to administrators.</CardDescription></div></CardHeader></Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		<Card className="p-4"><div className="grid gap-3 md:grid-cols-[1fr_160px_140px_190px_160px]"><input className="field" placeholder="Search results..." value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /><select className="field" aria-label="Academic year" value={filters.year} onChange={(event) => setFilters({ ...filters, year: event.target.value })}><option value="">All years</option>{years.map((year) => <option key={year} value={year}>{year}</option>)}</select><select className="field" aria-label="Term" value={filters.term} onChange={(event) => setFilters({ ...filters, term: event.target.value })}><option value="">All terms</option>{terms.map((term) => <option key={term} value={term}>{term}</option>)}</select><select className="field" aria-label="Examination" value={filters.examination} onChange={(event) => setFilters({ ...filters, examination: event.target.value })}><option value="">All examinations</option>{examinations.map((item) => <option key={item} value={item}>{item}</option>)}</select><select className="field" aria-label="Class" value={filters.className} onChange={(event) => setFilters({ ...filters, className: event.target.value })}><option value="">All classes</option>{classes.map((item) => <option key={item} value={item}>{item}</option>)}</select></div></Card>
		{!visible.length ? <EmptyState title="No results available yet" description="Results will appear after you submit marks and they have been processed." /> : <Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Examination</th><th className="px-6 py-4">Class</th><th className="px-6 py-4">Subject</th><th className="px-6 py-4">Students</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{visible.map((item) => <tr key={item.id}><td className="px-6 py-4 font-semibold">{item.examination.name}<div className="text-xs font-normal text-[var(--text-muted)]">{item.academicYear} · {item.term}</div></td><td className="px-6 py-4">{item.class.name}</td><td className="px-6 py-4">{item.subject.name}</td><td className="px-6 py-4">{item.studentCount}</td><td className="px-6 py-4"><Badge tone={statusTone(item.status)}>{item.status}</Badge></td><td className="px-6 py-4 text-right"><Button variant="outline" size="sm" loading={state.detailLoading && detail?.id === item.id} onClick={() => openDetail(item)}><Eye className="h-4 w-4" /> View result</Button></td></tr>)}</tbody></table></div></Card>}
		{detail ? <Card className="p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><CardTitle>{detail.examination.name}</CardTitle><CardDescription className="mt-1">{detail.class.name} · {detail.subject.name} · {detail.academicYear} · {detail.term}</CardDescription></div><Badge tone={statusTone(detail.status)}>{detail.status}</Badge></div><div className="mt-5 grid gap-4 sm:grid-cols-4"><div><p className="text-xs uppercase text-[var(--text-muted)]">Students</p><p className="mt-1 text-xl font-semibold">{detail.statistics.students}</p></div><div><p className="text-xs uppercase text-[var(--text-muted)]">Highest</p><p className="mt-1 text-xl font-semibold">{detail.statistics.highest}%</p></div><div><p className="text-xs uppercase text-[var(--text-muted)]">Lowest</p><p className="mt-1 text-xl font-semibold">{detail.statistics.lowest}%</p></div><div><p className="text-xs uppercase text-[var(--text-muted)]">Average / pass rate</p><p className="mt-1 text-xl font-semibold">{detail.statistics.average}% / {detail.statistics.passRate}%</p></div></div><div className="mt-6 overflow-x-auto rounded-xl border border-[var(--border)]"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Student ID</th><th className="px-4 py-3">Mark</th><th className="px-4 py-3">Grade</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{detail.students.map((student) => <tr key={student.id}><td className="px-4 py-3 font-semibold">{student.name}</td><td className="px-4 py-3 text-[var(--text-muted)]">{student.studentNumber || '-'}</td><td className="px-4 py-3">{student.mark} / {student.totalPossibleMarks} ({student.percentage}%)</td><td className="px-4 py-3 font-semibold">{student.grade || '-'}</td></tr>)}</tbody></table></div></Card> : null}
	</div>
}