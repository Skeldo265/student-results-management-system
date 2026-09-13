import { useEffect, useState } from 'react'
import { Plus, Users } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'

const initialForm = { firstName: '', middleName: '', lastName: '', dateOfBirth: '', gender: 'male', studentId: '', admissionDate: '', academicYearId: '', classGroupId: '', enrollmentDate: '', enrollmentStatus: 'active' }

function formatDate(value) {
	return value ? new Date(value).toLocaleDateString() : '-'
}

export function TeacherStudents() {
	const [tab, setTab] = useState('students')
	const [setup, setSetup] = useState({ allowed: false, academicYears: [], classes: [] })
	const [form, setForm] = useState(initialForm)
	const [state, setState] = useState({ loading: true, error: '', saving: false })
	const [studentState, setStudentState] = useState({ loading: true, students: [] })

	async function load() {
		setState((current) => ({ ...current, loading: true, error: '' }))
		const [setupResponse, studentsResponse] = await Promise.allSettled([http.get('/teacher/students/setup-options'), http.get('/teacher/students')])
		if (setupResponse.status === 'fulfilled') setSetup({ allowed: true, ...(setupResponse.value.data?.data ?? {}) })
		else setState((current) => ({ ...current, error: setupResponse.reason.response?.data?.message ?? 'Teacher student entry is not enabled.' }))
		if (studentsResponse.status === 'fulfilled') setStudentState({ loading: false, students: studentsResponse.value.data?.data?.classes ?? [] })
		else setStudentState({ loading: false, students: [] })
		setState((current) => ({ ...current, loading: false }))
	}

	useEffect(() => { load() }, [])

	async function saveStudent(event) {
		event.preventDefault()
		setState((current) => ({ ...current, saving: true, error: '' }))
		try { await http.post('/teacher/students', form); setForm(initialForm); setTab('students'); await load() } catch (error) { setState((current) => ({ ...current, saving: false, error: error.response?.data?.message ?? 'Unable to create student.' })) }
	}

	const classes = setup.classes.filter((item) => !form.academicYearId || item.academic_year_id === form.academicYearId)
	if (state.loading) return <EmptyState title="Loading students" description="Retrieving your student workspace." />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader className="mb-0"><div><Badge tone="info">Teacher workspace</Badge><CardTitle className="mt-3 text-3xl">My Students</CardTitle><CardDescription className="mt-2">Review students in your assigned classes. Student entry is controlled by your administrator.</CardDescription></div></CardHeader><div className="mt-5 flex gap-2 border-b border-[var(--border)]"><Button variant={tab === 'students' ? 'secondary' : 'ghost'} onClick={() => setTab('students')}><Users className="h-4 w-4" /> Students</Button>{setup.allowed ? <Button variant={tab === 'add' ? 'secondary' : 'ghost'} onClick={() => setTab('add')}><Plus className="h-4 w-4" /> Add student</Button> : null}</div></Card>
		{state.error && !setup.allowed ? <EmptyState title="Student entry is not enabled" description={state.error} actionLabel="Refresh" onAction={load} /> : null}
		{state.error && setup.allowed ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}
		{tab === 'students' ? studentState.students.length ? <div className="space-y-4">{studentState.students.map((classroom) => <Card key={classroom.id}><div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle className="text-xl">{classroom.className}</CardTitle><CardDescription className="mt-1">{classroom.formName}{classroom.streamName ? ` · ${classroom.streamName}` : ''} · {classroom.academicYear}</CardDescription></div><Badge tone="info">{classroom.students.length} students</Badge></div><div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Admission number</th><th className="px-4 py-3">Gender</th><th className="px-4 py-3">Date of birth</th><th className="px-4 py-3">Admission date</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{classroom.students.map((student) => <tr key={student.id}><td className="px-4 py-3 font-semibold">{student.name}</td><td className="px-4 py-3 text-[var(--text-muted)]">{student.studentId || '-'}</td><td className="px-4 py-3 capitalize">{student.gender || '-'}</td><td className="px-4 py-3 text-[var(--text-muted)]">{formatDate(student.dateOfBirth)}</td><td className="px-4 py-3 text-[var(--text-muted)]">{formatDate(student.admissionDate)}</td><td className="px-4 py-3 capitalize">{student.enrollmentStatus || '-'}</td></tr>)}</tbody></table></div></Card>)}</div> : <EmptyState title="No students to display" description="Students assigned to your classes will appear here." /> : null}
		{tab === 'add' && setup.allowed ? <Card><CardTitle>Add student</CardTitle><CardDescription className="mt-1">This creates a student record and enrollment. Guardian contacts can be added by school administration.</CardDescription><form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={saveStudent}><Input label="First name" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /><Input label="Middle name" value={form.middleName} onChange={(event) => setForm({ ...form, middleName: event.target.value })} /><Input label="Last name" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /><Input label="Student ID / admission number" required value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} /><Input label="Date of birth" type="date" required value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} /><Select label="Gender" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="unspecified">Prefer not to say</option></Select><Input label="Admission date" type="date" required value={form.admissionDate} onChange={(event) => setForm({ ...form, admissionDate: event.target.value })} /><Input label="Enrollment date" type="date" required value={form.enrollmentDate} onChange={(event) => setForm({ ...form, enrollmentDate: event.target.value })} /><Select label="Academic year" required value={form.academicYearId} onChange={(event) => setForm({ ...form, academicYearId: event.target.value, classGroupId: '' })}><option value="">Select year</option>{setup.academicYears.map((year) => <option key={year.id} value={year.id}>{year.year_label}</option>)}</Select><Select label="Class" required value={form.classGroupId} onChange={(event) => setForm({ ...form, classGroupId: event.target.value })}><option value="">Select class</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.class_name} ({item.academic_year})</option>)}</Select><div className="md:col-span-2 flex justify-end"><Button type="submit" loading={state.saving}><Plus className="h-4 w-4" /> Create student</Button></div></form></Card> : null}
	</div>
}