import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, ClipboardCheck, RefreshCw, RotateCcw, Search } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'

function errorText(error, fallback) {
	return error.response?.data?.message ?? fallback
}

function statusTone(status) {
	if (status === 'submitted' || status === 'approved') return 'success'
	if (status === 'returned') return 'warning'
	if (status === 'draft') return 'info'
	return 'neutral'
}

function statusLabel(status) {
	return status === 'not_started' ? 'Not submitted' : status.replace('_', ' ')
}

export function AdminMarks() {
	const [examinations, setExaminations] = useState([])
	const [selectedExamId, setSelectedExamId] = useState('')
	const [progress, setProgress] = useState([])
	const [filter, setFilter] = useState('all')
	const [search, setSearch] = useState('')
	const [state, setState] = useState({ loading: true, loadingProgress: false, error: '', busy: '' })

	async function loadExaminations() {
		try {
			const response = await http.get('/admin/examinations')
			const items = response.data?.data?.examinations ?? []
			setExaminations(items)
			setSelectedExamId((current) => current || String(items[0]?.id ?? ''))
			setState((current) => ({ ...current, loading: false, error: '' }))
		} catch (error) {
			setState((current) => ({ ...current, loading: false, error: errorText(error, 'Unable to load examinations.') }))
		}
	}

	async function loadProgress(examId = selectedExamId) {
		if (!examId) {
			setProgress([])
			return
		}
		setState((current) => ({ ...current, loadingProgress: true, error: '' }))
		try {
			const response = await http.get(`/admin/examinations/${examId}/mark-progress`)
			setProgress(response.data?.data?.progress ?? [])
			setState((current) => ({ ...current, loadingProgress: false }))
		} catch (error) {
			setProgress([])
			setState((current) => ({ ...current, loadingProgress: false, error: errorText(error, 'Unable to load mark submission progress.') }))
		}
	}

	useEffect(() => { loadExaminations() }, [])
	useEffect(() => { loadProgress() }, [selectedExamId])

	const selectedExam = examinations.find((exam) => String(exam.id) === String(selectedExamId))
	const summary = useMemo(() => ({
		total: progress.length,
		submitted: progress.filter((item) => ['submitted', 'approved'].includes(item.submission_status)).length,
		pending: progress.filter((item) => !['submitted', 'approved'].includes(item.submission_status)).length,
		complete: progress.filter((item) => Number(item.expected_count) > 0 && Number(item.entered_count) >= Number(item.expected_count)).length,
	}), [progress])

	const visibleProgress = progress.filter((item) => {
		const submitted = ['submitted', 'approved'].includes(item.submission_status)
		const matchesFilter = filter === 'all' || (filter === 'submitted' ? submitted : !submitted)
		const query = search.trim().toLowerCase()
		const matchesSearch = !query || `${item.teacher_name ?? ''} ${item.subject_name ?? ''} ${item.class_name ?? ''}`.toLowerCase().includes(query)
		return matchesFilter && matchesSearch
	})

	async function reopenSubmission(item) {
		const reason = window.prompt('Optional reason for returning these marks:', 'Please review and correct the submitted marks.')
		if (reason === null || !item.submission_id) return
		setState((current) => ({ ...current, busy: item.submission_id, error: '' }))
		try {
			await http.patch(`/admin/examinations/mark-submissions/${item.submission_id}/reopen`, { reason })
			await loadProgress()
		} catch (error) {
			setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to return marks to the teacher.') }))
		}
	}

	if (state.loading) return <EmptyState title="Loading mark progress" description="Retrieving examinations and teacher submissions." />
	if (state.error && !examinations.length) return <EmptyState title="Unable to load mark progress" description={state.error} actionLabel="Try again" onAction={loadExaminations} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"><div><Badge tone="info">Admin workspace</Badge><CardTitle className="mt-3 text-3xl">Marks submission</CardTitle><CardDescription className="mt-2 max-w-2xl text-base">Track which teacher assignments have submitted marks and follow up on outstanding entries before results are calculated.</CardDescription></div><div className="w-full lg:w-80"><Select label="Examination" value={selectedExamId} onChange={(event) => { setSelectedExamId(event.target.value); setFilter('all'); setSearch('') }}><option value="">Select examination</option>{examinations.map((exam) => <option key={exam.id} value={exam.id}>{exam.exam_name} · {exam.class_name}</option>)}</Select></div></CardHeader></Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		{!examinations.length ? <Card className="p-6"><EmptyState title="No examinations available" description="Create an examination before monitoring teacher mark submissions." /></Card> : null}
		{selectedExam ? <>
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<Card className="p-5"><div className="flex items-center justify-between"><span className="text-sm text-[var(--text-muted)]">Teacher assignments</span><ClipboardCheck className="h-5 w-5 text-[var(--brand)]" /></div><div className="mt-3 text-3xl font-bold">{summary.total}</div><p className="mt-1 text-sm text-[var(--text-muted)]">{selectedExam.class_name} · {selectedExam.term_name}</p></Card>
				<Card className="p-5"><div className="flex items-center justify-between"><span className="text-sm text-[var(--text-muted)]">Submitted</span><CheckCircle2 className="h-5 w-5 text-emerald-600" /></div><div className="mt-3 text-3xl font-bold text-emerald-700">{summary.submitted}</div><p className="mt-1 text-sm text-[var(--text-muted)]">Ready for review</p></Card>
				<Card className="p-5"><div className="flex items-center justify-between"><span className="text-sm text-[var(--text-muted)]">Not submitted</span><AlertCircle className="h-5 w-5 text-amber-600" /></div><div className="mt-3 text-3xl font-bold text-amber-700">{summary.pending}</div><p className="mt-1 text-sm text-[var(--text-muted)]">Needs teacher follow-up</p></Card>
				<Card className="p-5"><div className="flex items-center justify-between"><span className="text-sm text-[var(--text-muted)]">Complete markbooks</span><CheckCircle2 className="h-5 w-5 text-sky-600" /></div><div className="mt-3 text-3xl font-bold text-sky-700">{summary.complete}</div><p className="mt-1 text-sm text-[var(--text-muted)]">All students have a mark</p></Card>
			</div>
			<Card className="overflow-hidden p-0"><div className="flex flex-col gap-3 border-b border-[var(--border)] p-5 lg:flex-row lg:items-end lg:justify-between"><div><CardTitle className="text-xl">Teacher submission status</CardTitle><CardDescription className="mt-1">Each row represents one teacher, subject, and class assignment.</CardDescription></div><div className="flex flex-col gap-3 sm:flex-row"><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" /><Input aria-label="Search teacher submissions" className="pl-9" placeholder="Search teacher or subject" value={search} onChange={(event) => setSearch(event.target.value)} /></div><div className="flex rounded-2xl bg-[var(--surface-muted)] p-1"><Button size="sm" variant={filter === 'all' ? 'primary' : 'ghost'} onClick={() => setFilter('all')}>All</Button><Button size="sm" variant={filter === 'submitted' ? 'primary' : 'ghost'} onClick={() => setFilter('submitted')}>Submitted</Button><Button size="sm" variant={filter === 'pending' ? 'primary' : 'ghost'} onClick={() => setFilter('pending')}>Pending</Button></div><Button variant="outline" size="sm" onClick={() => loadProgress()} loading={state.loadingProgress}><RefreshCw className="h-4 w-4" /> Refresh</Button></div></div><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Teacher</th><th className="px-6 py-4">Subject</th><th className="px-6 py-4">Marks entered</th><th className="px-6 py-4">Submission</th><th className="px-6 py-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{visibleProgress.map((item) => { const isSubmitted = ['submitted', 'approved'].includes(item.submission_status); const complete = Number(item.expected_count) > 0 && Number(item.entered_count) >= Number(item.expected_count); return <tr key={`${item.exam_subject_id}-${item.teacher_id ?? 'unassigned'}`}><td className="px-6 py-4"><div className="font-semibold">{item.teacher_name || 'No teacher assigned'}</div><div className="text-xs text-[var(--text-muted)]">{item.class_name}</div></td><td className="px-6 py-4"><div className="font-medium">{item.subject_name}</div><div className="text-xs text-[var(--text-muted)]">Maximum {item.max_marks} marks</div></td><td className="px-6 py-4"><div className="font-semibold">{item.entered_count} / {item.expected_count}</div><div className={`mt-1 text-xs ${complete ? 'text-emerald-700' : 'text-amber-700'}`}>{complete ? 'Complete' : 'Incomplete markbook'}</div></td><td className="px-6 py-4"><Badge tone={statusTone(item.submission_status)}>{statusLabel(item.submission_status)}</Badge></td><td className="px-6 py-4 text-right">{isSubmitted && item.submission_id ? <Button variant="outline" size="sm" loading={state.busy === item.submission_id} onClick={() => reopenSubmission(item)}><RotateCcw className="h-4 w-4" /> Return</Button> : <span className="text-xs text-[var(--text-muted)]">Follow up with teacher</span>}</td></tr> })}</tbody></table>{state.loadingProgress ? <div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading submission progress...</div> : null}{!state.loadingProgress && !visibleProgress.length ? <EmptyState title="No matching assignments" description={progress.length ? 'Try a different status or search term.' : 'No teacher assignments are configured for this examination yet.'} /> : null}</div></Card>
		</> : null}
	</div>
}