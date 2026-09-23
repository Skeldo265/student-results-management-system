import { useEffect, useState } from 'react'
import { Save, Send } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'

export function TeacherMarks() {
	const [workspaces, setWorkspaces] = useState([])
	const [state, setState] = useState({ loading: true, error: '', saving: '' })

	async function loadWorkspace() {
		try {
			const response = await http.get('/teacher/marks/workspace')
			setWorkspaces(response.data?.data?.workspaces ?? [])
			setState({ loading: false, error: '', saving: '' })
		} catch (error) { setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load assigned marks.', saving: '' }) }
	}

	useEffect(() => { loadWorkspace() }, [])

	function updateMark(workspaceId, studentId, value) {
		setWorkspaces((current) => current.map((workspace) => workspace.examSubjectId !== workspaceId ? workspace : { ...workspace, students: workspace.students.map((student) => student.id === studentId ? { ...student, rawScore: value } : student) }))
	}

	async function saveMarks(workspace, submit) {
		setState((current) => ({ ...current, saving: `${workspace.examSubjectId}-${submit ? 'submit' : 'draft'}`, error: '' }))
		try {
			await http.put(`/teacher/marks/${workspace.examSubjectId}`, { submit, marks: workspace.students.map((student) => ({ studentId: student.id, rawScore: student.rawScore, isAbsent: student.isAbsent, remark: student.remark })) })
			await loadWorkspace()
		} catch (error) { setState((current) => ({ ...current, saving: '', error: error.response?.data?.message ?? 'Unable to save marks.' })) }
	}

	if (state.loading) return <EmptyState title="Loading mark entry" description="Retrieving your assigned examination workspaces." />
	if (state.error && !workspaces.length) return <EmptyState title="Unable to load mark entry" description={state.error} actionLabel="Try again" onAction={loadWorkspace} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8">
			<CardHeader>
				<Badge tone="info">Teacher workspace</Badge>
				<CardTitle className="mt-3 text-3xl">Enter Marks</CardTitle>
				<CardDescription className="mt-2">Save drafts while working. Submit only when the mark list is complete; submitted marks can be reopened by an administrator.</CardDescription>
			</CardHeader>
		</Card>
		{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		{!workspaces.length ? <EmptyState title="No open examination assignments" description="You will see mark-entry workspaces here when an administrator opens an examination for your assigned subject and class." /> : null}
		{workspaces.map((workspace) => { const locked = workspace.submissionStatus === 'submitted' || workspace.submissionStatus === 'approved'; const savingKey = state.saving?.startsWith(workspace.examSubjectId); return <Card key={workspace.examSubjectId} className="overflow-hidden p-0"><div className="border-b border-[var(--border)] p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle>{workspace.subjectName} · {workspace.className}</CardTitle><CardDescription className="mt-1">{workspace.examName} · Maximum {workspace.maxMarks} marks</CardDescription></div><Badge tone={workspace.submissionStatus === 'submitted' ? 'success' : workspace.submissionStatus === 'returned' ? 'warning' : 'info'}>{workspace.submissionStatus}</Badge></div></div><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-3">Student</th><th className="px-6 py-3">Student ID</th><th className="px-6 py-3">Mark / {workspace.maxMarks}</th><th className="px-6 py-3">Remark</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{workspace.students.map((student) => <tr key={student.id}><td className="px-6 py-3 font-medium">{student.name}</td><td className="px-6 py-3">{student.studentNumber || '-'}</td><td className="px-6 py-3"><Input aria-label={`Mark for ${student.name}`} type="number" min="0" max={workspace.maxMarks} value={student.rawScore} disabled={locked} onChange={(event) => updateMark(workspace.examSubjectId, student.id, event.target.value)} /></td><td className="px-6 py-3"><Input aria-label={`Remark for ${student.name}`} value={student.remark} disabled={locked} onChange={(event) => setWorkspaces((current) => current.map((item) => item.examSubjectId !== workspace.examSubjectId ? item : { ...item, students: item.students.map((entry) => entry.id === student.id ? { ...entry, remark: event.target.value } : entry) }))} /></td></tr>)}</tbody></table></div><div className="flex justify-end gap-2 border-t border-[var(--border)] p-4"><Button variant="outline" disabled={locked || savingKey} loading={state.saving === `${workspace.examSubjectId}-draft`} onClick={() => saveMarks(workspace, false)}><Save className="h-4 w-4" /> Save draft</Button><Button disabled={locked || savingKey} loading={state.saving === `${workspace.examSubjectId}-submit`} onClick={() => saveMarks(workspace, true)}><Send className="h-4 w-4" /> Submit marks</Button></div></Card> })}
	</div>
}