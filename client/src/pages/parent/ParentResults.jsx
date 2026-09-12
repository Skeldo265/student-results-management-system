import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'

export function ParentResults() {
	const [data, setData] = useState({ children: [], results: [] })
	const [state, setState] = useState({ loading: true, error: '' })
	async function loadResults() { setState({ loading: true, error: '' }); try { const response = await http.get('/parent/results'); setData(response.data?.data ?? { children: [], results: [] }); setState({ loading: false, error: '' }) } catch (error) { setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load published results.' }) } }
	useEffect(() => { loadResults() }, [])
	if (state.loading) return <EmptyState title="Loading child results" description="Retrieving published results from the school portal." />
	if (state.error) return <EmptyState title="Unable to load child results" description={state.error} actionLabel="Try again" onAction={loadResults} />
	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center"><div><Badge tone="info">Parent portal</Badge><CardTitle className="mt-3 text-3xl">Child Results</CardTitle><CardDescription className="mt-2">Only children linked to your verified guardian record are shown here.</CardDescription></div><Button variant="outline" onClick={loadResults}><RefreshCw className="h-4 w-4" /> Refresh</Button></CardHeader></Card>
		{!data.children.length ? <EmptyState title="No linked students yet" description="Ask the school to register your student and connect your guardian contact details." /> : null}
		{data.children.length ? <Card><CardTitle className="text-xl">Linked students</CardTitle><div className="mt-4 grid gap-3 sm:grid-cols-2">{data.children.map((child) => <div className="rounded-2xl border border-[var(--border)] p-4" key={child.id}><div className="font-semibold">{child.student_name}</div><div className="mt-1 text-sm text-[var(--text-muted)]">Student ID: {child.student_id || '-'} · {child.class_name || 'Class not assigned'}</div></div>)}</div></Card> : null}
		{data.results.length ? <Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Student</th><th className="px-6 py-4">Class / period</th><th className="px-6 py-4">Total</th><th className="px-6 py-4">Average</th><th className="px-6 py-4">Grade</th><th className="px-6 py-4">Position</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{data.results.map((result) => <tr key={result.id}><td className="px-6 py-4 font-semibold">{result.student_name}</td><td className="px-6 py-4">{result.class_name}<div className="text-xs text-[var(--text-muted)]">{result.academic_year} · {result.term_name}</div></td><td className="px-6 py-4">{result.total_marks}/{result.total_possible_marks}</td><td className="px-6 py-4">{Number(result.average_percentage).toFixed(2)}%</td><td className="px-6 py-4"><Badge tone="success">{result.overall_grade_letter || '-'}</Badge></td><td className="px-6 py-4">{result.class_position || '-'}</td></tr>)}</tbody></table></div></Card> : data.children.length ? <EmptyState title="No published results yet" description="Published results for linked students will appear here. Results are also delivered through the guardian's saved SMS, WhatsApp, or email preference." /> : null}
	</div>
}