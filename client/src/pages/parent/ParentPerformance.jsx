import { useEffect, useState } from 'react'
import { RefreshCw, TrendingUp } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Select } from '../../components/ui/Select'

export function ParentPerformance() {
	const [data, setData] = useState({ children: [], terms: [], subjects: [], statistics: null, selectedChild: null })
	const [selectedChildId, setSelectedChildId] = useState('')
	const [state, setState] = useState({ loading: true, error: '' })

	async function loadPerformance(studentId = selectedChildId) {
		setState({ loading: true, error: '' })
		try {
			const response = await http.get('/parent/performance', { params: studentId ? { studentId } : {} })
			const nextData = response.data?.data ?? { children: [], terms: [], subjects: [], statistics: null }
			setData(nextData)
			setSelectedChildId(nextData.selectedChild?.id || nextData.children?.[0]?.id || '')
			setState({ loading: false, error: '' })
		} catch (error) { setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load performance.' }) }
	}

	useEffect(() => {
		let isMounted = true
		http.get('/parent/performance').then((response) => {
			if (!isMounted) return
			const nextData = response.data?.data ?? { children: [], terms: [], subjects: [], statistics: null }
			setData(nextData)
			setSelectedChildId(nextData.selectedChild?.id || nextData.children?.[0]?.id || '')
			setState({ loading: false, error: '' })
		}).catch((error) => {
			if (isMounted) setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load performance.' })
		})
		return () => { isMounted = false }
	}, [])
	if (state.loading) return <EmptyState title="Loading performance" description="Calculating published academic progress." />
	if (state.error) return <EmptyState title="Unable to load performance" description={state.error} actionLabel="Try again" onAction={() => loadPerformance()} />

	const statistics = data.statistics ?? { average: 0, highest: 0, lowest: 0, resultCount: 0 }
	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0 flex-col sm:flex-row sm:items-center sm:justify-between"><div><Badge tone="info">Parent portal</Badge><CardTitle className="mt-3 text-3xl">Child Performance</CardTitle><CardDescription className="mt-2">Track published averages, subject progress, and academic trends.</CardDescription></div><Button variant="outline" onClick={() => loadPerformance()}><RefreshCw className="h-4 w-4" /> Refresh</Button></CardHeader><div className="mt-5 max-w-md"><Select label="Select child" value={selectedChildId} onChange={(event) => { setSelectedChildId(event.target.value); loadPerformance(event.target.value) }}>{data.children.map((child) => <option key={child.id} value={child.id}>{child.student_name} - {child.class_name || 'Class not assigned'}</option>)}</Select></div></Card>
		{!data.selectedChild ? <EmptyState title="No children linked" description="Your school has not linked a student record to this parent account yet." /> : <><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Card className="p-5"><CardDescription>Overall average</CardDescription><p className="mt-2 text-3xl font-semibold">{statistics.average.toFixed(2)}%</p></Card><Card className="p-5"><CardDescription>Highest average</CardDescription><p className="mt-2 text-3xl font-semibold">{statistics.highest.toFixed(2)}%</p></Card><Card className="p-5"><CardDescription>Lowest average</CardDescription><p className="mt-2 text-3xl font-semibold">{statistics.lowest.toFixed(2)}%</p></Card><Card className="p-5"><CardDescription>Published results</CardDescription><p className="mt-2 text-3xl font-semibold">{statistics.resultCount}</p></Card></section><Card className="overflow-hidden p-0"><CardHeader><div><CardTitle>Progress by term</CardTitle><CardDescription>{data.selectedChild.student_name}&apos;s published result history</CardDescription></div></CardHeader>{data.terms.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Academic year</th><th className="px-6 py-4">Term</th><th className="px-6 py-4">Average</th><th className="px-6 py-4">Grade</th><th className="px-6 py-4">Class position</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{data.terms.map((term) => <tr key={term.id}><td className="px-6 py-4">{term.academic_year}</td><td className="px-6 py-4">{term.term_name}</td><td className="px-6 py-4 font-semibold">{term.average_percentage.toFixed(2)}%</td><td className="px-6 py-4"><Badge tone="success">{term.overall_grade_letter || '-'}</Badge></td><td className="px-6 py-4">{term.class_position || '-'} / {term.class_size}</td></tr>)}</tbody></table></div> : <EmptyState title="No published performance yet" description="Performance data will appear after results are published." />}</Card><Card className="overflow-hidden p-0"><CardHeader><div><CardTitle><TrendingUp className="mr-2 inline h-5 w-5" />Subject performance</CardTitle><CardDescription>Published subject marks across the available terms</CardDescription></div></CardHeader>{data.subjects.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Subject</th><th className="px-6 py-4">Academic year</th><th className="px-6 py-4">Term</th><th className="px-6 py-4">Mark</th><th className="px-6 py-4">Percentage</th><th className="px-6 py-4">Grade</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{data.subjects.map((subject, index) => <tr key={`${subject.subject_name}-${subject.academic_year}-${subject.term_name}-${index}`}><td className="px-6 py-4 font-semibold">{subject.subject_name}</td><td className="px-6 py-4">{subject.academic_year}</td><td className="px-6 py-4">{subject.term_name}</td><td className="px-6 py-4">{subject.exam_marks} / {subject.total_possible_marks}</td><td className="px-6 py-4">{subject.percentage_score.toFixed(2)}%</td><td className="px-6 py-4"><Badge tone="info">{subject.grade_letter || '-'}</Badge></td></tr>)}</tbody></table></div> : <EmptyState title="No subject performance yet" description="Published subject marks will appear here." />}</Card></>}
	</div>
}