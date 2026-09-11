import { useEffect, useState } from 'react'
import { Check, Eye, Printer, RefreshCw, Send } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'

function errorText(error, fallback) { return error.response?.data?.message ?? fallback }

export function AdminResults() {
	const [results, setResults] = useState([])
	const [examinations, setExaminations] = useState([])
	const [state, setState] = useState({ loading: true, error: '', busy: '' })
	const [detail, setDetail] = useState(null)

	async function loadResults() {
		setState((current) => ({ ...current, loading: true, error: '' }))
		const [resultResponse, examResponse] = await Promise.allSettled([http.get('/admin/results'), http.get('/admin/examinations')])
		const errors = []
		if (resultResponse.status === 'fulfilled') setResults(resultResponse.value.data?.data?.results ?? [])
		else errors.push(errorText(resultResponse.reason, 'Unable to load results.'))
		if (examResponse.status === 'fulfilled') setExaminations(examResponse.value.data?.data?.examinations ?? [])
		else errors.push(errorText(examResponse.reason, 'Unable to load examinations.'))
		setState({ loading: false, error: errors.join(' '), busy: '' })
	}

	useEffect(() => { loadResults() }, [])

	async function calculate(exam) {
		setState((current) => ({ ...current, busy: `calculate-${exam.id}`, error: '' }))
		try { await http.post(`/admin/results/calculate/${exam.id}`); await loadResults() } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to calculate results.') })) }
	}

	async function updateStatus(result, status) {
		setState((current) => ({ ...current, busy: `${status}-${result.id}`, error: '' }))
		try { await http.patch(`/admin/results/${result.id}/status`, { status }); await loadResults() } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to update result status.') })) }
	}

	async function release(result) {
		setState((current) => ({ ...current, busy: `release-${result.id}`, error: '' }))
		try { await http.post(`/admin/results/${result.id}/release`); await loadResults() } catch (error) { setState((current) => ({ ...current, busy: '', error: errorText(error, 'Unable to release result.') })) }
	}

	async function printResults() {
		try { const response = await http.get('/admin/results/print', { responseType: 'blob' }); const url = URL.createObjectURL(response.data); window.open(url, '_blank', 'noopener,noreferrer') } catch (error) { setState((current) => ({ ...current, error: errorText(error, 'Unable to prepare printable results.') })) }
	}

	async function openDetails(result) { try { const response = await http.get(`/admin/results/${result.id}`); setDetail(response.data?.data) } catch (error) { setState((current) => ({ ...current, error: errorText(error, 'Unable to load result details.') })) } }

	if (state.loading) return <EmptyState title="Loading results" description="Retrieving calculated results from the server." />
	if (state.error && !results.length && !examinations.length) return <EmptyState title="Unable to load results" description={state.error} actionLabel="Try again" onAction={loadResults} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center"><div><Badge tone="info">Admin workspace</Badge><CardTitle className="mt-3 text-3xl">Results</CardTitle><CardDescription className="mt-2 max-w-2xl text-base">Results are calculated from submitted teacher marks. Review, approve, release, or print them here.</CardDescription></div><Button variant="outline" onClick={printResults}><Printer className="h-4 w-4" /> Print approved results</Button></CardHeader></Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		<Card className="p-6"><CardTitle className="text-xl">Calculate results</CardTitle><CardDescription className="mt-1">Close an examination first. The system calculates totals, averages, grades, and class positions from submitted marks.</CardDescription><div className="mt-4 divide-y divide-[var(--border)]">{examinations.filter((exam) => exam.status === 'locked').map((exam) => <div key={exam.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><strong>{exam.exam_name}</strong><div className="text-sm text-[var(--text-muted)]">{exam.class_name} · {exam.academic_year} · {exam.term_name}</div></div><Button variant="outline" size="sm" loading={state.busy === `calculate-${exam.id}`} onClick={() => calculate(exam)}><RefreshCw className="h-4 w-4" /> Calculate</Button></div>)}{!examinations.some((exam) => exam.status === 'locked') ? <p className="py-3 text-sm text-[var(--text-muted)]">No locked examinations are ready for calculation.</p> : null}</div></Card>
		<Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Student</th><th className="px-6 py-4">Class / period</th><th className="px-6 py-4">Total</th><th className="px-6 py-4">Average</th><th className="px-6 py-4">Grade</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{results.map((result) => <tr key={result.id}><td className="px-6 py-4"><div className="font-semibold">{result.student_name}</div><div className="text-xs text-[var(--text-muted)]">{result.student_number || '-'}</div></td><td className="px-6 py-4">{result.class_name}<div className="text-xs text-[var(--text-muted)]">{result.academic_year} · {result.term_name}</div></td><td className="px-6 py-4">{result.total_marks}/{result.total_possible_marks}</td><td className="px-6 py-4">{Number(result.average_percentage).toFixed(2)}%</td><td className="px-6 py-4 font-semibold">{result.overall_grade_letter || '-'}</td><td className="px-6 py-4"><Badge tone={result.result_status === 'released' ? 'success' : result.result_status === 'approved' ? 'info' : 'neutral'}>{result.result_status}</Badge></td><td className="px-6 py-4"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => openDetails(result)}><Eye className="h-4 w-4" /> Review</Button>{result.result_status === 'calculated' ? <Button variant="outline" size="sm" loading={state.busy === `reviewed-${result.id}`} onClick={() => updateStatus(result, 'reviewed')}><Check className="h-4 w-4" /> Review</Button> : null}{['reviewed', 'calculated'].includes(result.result_status) ? <Button variant="outline" size="sm" loading={state.busy === `approved-${result.id}`} onClick={() => updateStatus(result, 'approved')}><Check className="h-4 w-4" /> Approve</Button> : null}{result.result_status === 'approved' ? <Button size="sm" loading={state.busy === `release-${result.id}`} onClick={() => release(result)}><Send className="h-4 w-4" /> Release</Button> : null}</div></td></tr>)}</tbody></table>{!results.length ? <EmptyState title="No calculated results yet" description="Results will appear here after an examination is closed and calculated from submitted marks." /> : null}</div></Card>
		<Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.summary.student_name ?? 'Result review'} description={detail ? `${detail.summary.academic_year} · ${detail.summary.term_name} · ${detail.summary.class_name}` : ''}>{detail ? <div className="space-y-4"><div className="grid grid-cols-2 gap-3 text-sm"><div>Total: <strong>{detail.summary.total_marks}/{detail.summary.total_possible_marks}</strong></div><div>Average: <strong>{Number(detail.summary.average_percentage).toFixed(2)}%</strong></div><div>Grade: <strong>{detail.summary.overall_grade_letter || '-'}</strong></div><div>Position: <strong>{detail.summary.class_position || '-'}</strong></div></div><div className="divide-y divide-[var(--border)]">{detail.subjects.map((subject) => <div key={subject.id} className="flex justify-between py-2 text-sm"><span>{subject.subject_name}</span><span>{subject.exam_marks}/{subject.total_possible_marks} · {subject.grade_letter || '-'}</span></div>)}</div></div> : null}</Modal>
	</div>
}