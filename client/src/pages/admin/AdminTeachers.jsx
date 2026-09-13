import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'

export function AdminTeachers() {
	const [items, setItems] = useState([])
	const initialForm = { employeeNumber: '', firstName: '', middleName: '', lastName: '', email: '', password: '', phoneNumber: '', qualification: '' }
	const [form, setForm] = useState(initialForm)
	const [options, setOptions] = useState({ subjects: [], classes: [], academicYears: [] })
	const [assignment, setAssignment] = useState({ teacherId: '', subjectId: '', classGroupId: '', academicYearId: '' })
	const [state, setState] = useState({ loading: true, error: '', saving: false, assigning: false })

	async function loadTeachers() {
		try {
			const response = await http.get('/admin/teachers')
			const assignmentResponse = await http.get('/admin/assignment-options')
			setItems(response.data?.data?.items ?? [])
			setOptions(assignmentResponse.data?.data ?? { subjects: [], classes: [], academicYears: [] })
			setState({ loading: false, error: '', saving: false, assigning: false })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load teachers.', saving: false })
		}
	}

	useEffect(() => { loadTeachers() }, [])

	async function saveTeacher(event) {
		event.preventDefault()
		setState((current) => ({ ...current, saving: true, error: '' }))
		try {
			await http.post('/admin/teachers', form)
			setForm(initialForm)
			await loadTeachers()
		} catch (error) {
			setState((current) => ({ ...current, saving: false, error: error.response?.data?.message ?? 'Unable to create teacher.' }))
		}
	}

	async function saveAssignment(event) {
		event.preventDefault()
		setState((current) => ({ ...current, assigning: true, error: '' }))
		try {
			await http.post('/admin/teacher-assignments', assignment)
			setAssignment({ teacherId: '', subjectId: '', classGroupId: '', academicYearId: '' })
			await loadTeachers()
			setState((current) => ({ ...current, assigning: false }))
		} catch (error) {
			setState((current) => ({ ...current, assigning: false, error: error.response?.data?.message ?? 'Unable to create assignment.' }))
		}
	}

	if (state.loading) return <EmptyState title="Loading teachers" description="Retrieving staff records from the server." />
	if (state.error && !items.length) return <EmptyState title="Unable to load teachers" description={state.error} actionLabel="Try again" onAction={loadTeachers} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader><div><Badge tone="info">Admin workspace</Badge><CardTitle className="mt-3 text-3xl">Teachers</CardTitle><CardDescription className="mt-2">Create teacher profiles and login accounts. Teachers must change the password you set when they sign in for the first time.</CardDescription></div></CardHeader></Card>
		<Card className="p-6"><form className="grid gap-4 md:grid-cols-4" onSubmit={saveTeacher}><Input label="Employee number" name="employeeNumber" value={form.employeeNumber} onChange={(event) => setForm({ ...form, employeeNumber: event.target.value })} required /><Input label="First name" name="firstName" value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} required /><Input label="Middle name" name="middleName" value={form.middleName} onChange={(event) => setForm({ ...form, middleName: event.target.value })} /><Input label="Last name" name="lastName" value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} required /><Input label="Email" name="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /><Input label="Initial password" name="password" type="password" minLength="8" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required autoComplete="new-password" /><Input label="Phone" name="phoneNumber" value={form.phoneNumber} onChange={(event) => setForm({ ...form, phoneNumber: event.target.value })} /><Input label="Qualification" name="qualification" value={form.qualification} onChange={(event) => setForm({ ...form, qualification: event.target.value })} /><Button type="submit" loading={state.saving}><Plus className="h-4 w-4" /> Add teacher</Button></form>{state.error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}</Card>
		<Card className="p-6"><CardTitle className="text-xl">Assign teacher</CardTitle><CardDescription className="mt-1">Connect a teacher, subject, class, and academic year for grade entry.</CardDescription><form className="mt-4 grid gap-4 md:grid-cols-4" onSubmit={saveAssignment}><select className="rounded-xl border border-[var(--border)] bg-transparent px-3 py-2" aria-label="Teacher" value={assignment.teacherId} onChange={(event) => setAssignment({ ...assignment, teacherId: event.target.value })} required><option value="">Teacher</option>{items.map((item) => <option key={item.id} value={item.id}>{item.first_name} {item.last_name}</option>)}</select><select className="rounded-xl border border-[var(--border)] bg-transparent px-3 py-2" aria-label="Subject" value={assignment.subjectId} onChange={(event) => setAssignment({ ...assignment, subjectId: event.target.value })} required><option value="">Subject</option>{options.subjects.map((item) => <option key={item.id} value={item.id}>{item.subject_name}</option>)}</select><select className="rounded-xl border border-[var(--border)] bg-transparent px-3 py-2" aria-label="Class" value={assignment.classGroupId} onChange={(event) => setAssignment({ ...assignment, classGroupId: event.target.value })} required><option value="">Class</option>{options.classes.map((item) => <option key={item.id} value={item.id}>{item.class_name} ({item.academic_year})</option>)}</select><select className="rounded-xl border border-[var(--border)] bg-transparent px-3 py-2" aria-label="Academic year" value={assignment.academicYearId} onChange={(event) => setAssignment({ ...assignment, academicYearId: event.target.value })} required><option value="">Academic year</option>{options.academicYears.map((item) => <option key={item.id} value={item.id}>{item.year_label}</option>)}</select><Button type="submit" loading={state.assigning}><Plus className="h-4 w-4" /> Save assignment</Button></form></Card>
		<Card className="overflow-hidden p-0"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Employee number</th><th className="px-6 py-4">Teacher</th><th className="px-6 py-4">Contact</th><th className="px-6 py-4">Subject and class</th><th className="px-6 py-4">Status</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{items.map((item) => <tr key={item.id}><td className="px-6 py-4 font-semibold">{item.employee_number}</td><td className="px-6 py-4">{[item.first_name, item.middle_name, item.last_name].filter(Boolean).join(' ')}</td><td className="px-6 py-4">{item.email || item.phone_number || '-'}</td><td className="px-6 py-4">{item.assignments?.length ? <div className="space-y-1">{item.assignments.map((assignment) => <div key={`${assignment.subjectName}-${assignment.className}-${assignment.academicYear}`}><span className="font-medium">{assignment.subjectName}</span><span className="text-[var(--text-muted)]"> · {assignment.className} ({assignment.academicYear})</span></div>)}</div> : <span className="text-[var(--text-muted)]">Not assigned</span>}</td><td className="px-6 py-4">{item.employment_status}</td></tr>)}</tbody></table></div>{!items.length ? <EmptyState title="No teachers have been created yet" description="Create your first teacher above." /> : null}</Card>
	</div>
}