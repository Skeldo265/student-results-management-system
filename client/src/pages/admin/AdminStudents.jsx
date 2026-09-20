import { useEffect, useMemo, useState } from 'react'
import { Edit3, Eye, Plus, Search } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'

const initialForm = { firstName: '', middleName: '', lastName: '', dateOfBirth: '', gender: 'male', studentId: '', admissionDate: '', academicYearId: '', classGroupId: '', enrollmentDate: '', enrollmentStatus: 'active', guardian: { firstName: '', lastName: '', relationshipType: '', phone: '', whatsapp: '', email: '', preferredChannel: 'sms', secondaryChannel: '' } }
const errorText = (error, fallback) => error.response?.data?.message ?? fallback

export function AdminStudents() {
	const [students, setStudents] = useState([])
	const [options, setOptions] = useState({ academicYears: [], classes: [] })
	const [state, setState] = useState({ loading: true, error: '', saving: false, permissionsSaving: false })
	const [search, setSearch] = useState('')
	const [modal, setModal] = useState(false)
	const [editingStudentId, setEditingStudentId] = useState(null)
	const [form, setForm] = useState(initialForm)
	const [detail, setDetail] = useState(null)
	const [permissionModal, setPermissionModal] = useState(false)
	const [permissionSearch, setPermissionSearch] = useState('')
	const [teacherPermissions, setTeacherPermissions] = useState({ allowAllTeachers: false, teachers: [] })

	async function loadStudents() {
		const [studentsResponse, optionsResponse, permissionsResponse] = await Promise.allSettled([http.get('/admin/students'), http.get('/admin/students/setup-options'), http.get('/admin/students/teacher-permissions')])
		const errors = []
		if (studentsResponse.status === 'fulfilled') setStudents(studentsResponse.value.data?.data?.students ?? [])
		else errors.push(errorText(studentsResponse.reason, 'Unable to load students.'))
		if (optionsResponse.status === 'fulfilled') setOptions(optionsResponse.value.data?.data ?? { academicYears: [], classes: [] })
		else errors.push(errorText(optionsResponse.reason, 'Unable to load student setup options.'))
		if (permissionsResponse.status === 'fulfilled') setTeacherPermissions(permissionsResponse.value.data?.data ?? { allowAllTeachers: false, teachers: [] })
		else errors.push(errorText(permissionsResponse.reason, 'Unable to load teacher permissions.'))
		setState({ loading: false, error: errors.join(' '), saving: false, permissionsSaving: false })
	}

	useEffect(() => { loadStudents() }, [])
	const filteredStudents = useMemo(() => { const query = search.trim().toLowerCase(); return students.filter((student) => !query || [student.student_id, student.first_name, student.last_name, student.class_name].filter(Boolean).some((value) => String(value).toLowerCase().includes(query))) }, [students, search])
	const setupIncomplete = !options.academicYears.length || !options.classes.length

	function updateForm(event) {
		const { name, value } = event.target
		if (name.startsWith('guardian.')) { const key = name.split('.')[1]; setForm((current) => ({ ...current, guardian: { ...current.guardian, [key]: value } })) } else setForm((current) => ({ ...current, [name]: value }))
	}

	async function saveStudent(event) {
		event.preventDefault(); setState((current) => ({ ...current, saving: true, error: '' }))
		try { await (editingStudentId ? http.put(`/admin/students/${editingStudentId}`, form) : http.post('/admin/students', { ...form, guardians: [form.guardian] })); setModal(false); setEditingStudentId(null); setForm(initialForm); await loadStudents() } catch (error) { setState((current) => ({ ...current, saving: false, error: errorText(error, editingStudentId ? 'Unable to update student.' : 'Unable to create student.') })) }
	}

	async function openDetails(student) {
		try { const response = await http.get(`/admin/students/${student.id}`); setDetail(response.data?.data) } catch (error) { setState((current) => ({ ...current, error: errorText(error, 'Unable to load student details.') })) }
	}

	function editStudent(detailData) {
		const guardian = detailData.guardians?.[0]
		const enrollment = detailData.history?.[0]
		setForm({ firstName: detailData.student.first_name || '', middleName: detailData.student.middle_name || '', lastName: detailData.student.last_name || '', dateOfBirth: detailData.student.date_of_birth?.slice(0, 10) || '', gender: detailData.student.gender || 'male', studentId: detailData.student.student_id || '', admissionDate: detailData.student.admission_date?.slice(0, 10) || '', academicYearId: enrollment?.academic_year_id || '', classGroupId: enrollment?.class_group_id || '', enrollmentDate: enrollment?.start_date?.slice(0, 10) || '', enrollmentStatus: detailData.student.enrollment_status || 'active', guardian: guardian ? { firstName: guardian.first_name || '', lastName: guardian.last_name || '', relationshipType: guardian.relationship_type || '', phone: guardian.primary_phone || '', whatsapp: guardian.whatsapp_phone || '', email: guardian.email || '', preferredChannel: guardian.preferred_channel || 'sms', secondaryChannel: '' } : initialForm.guardian })
		setEditingStudentId(detailData.student.id)
		setDetail(null)
		setModal(true)
	}

	async function saveTeacherPermissions() {
		setState((current) => ({ ...current, permissionsSaving: true, error: '' }))
		try {
			await http.put('/admin/students/teacher-permissions', { allowAllTeachers: teacherPermissions.allowAllTeachers, teacherIds: teacherPermissions.teachers.filter((teacher) => teacher.allowed).map((teacher) => teacher.id) })
			setPermissionModal(false)
			await loadStudents()
		} catch (error) { setState((current) => ({ ...current, permissionsSaving: false, error: errorText(error, 'Unable to save teacher permissions.') })) }
	}

	const visiblePermissionTeachers = teacherPermissions.teachers.filter((teacher) => `${teacher.first_name} ${teacher.last_name} ${teacher.employee_number}`.toLowerCase().includes(permissionSearch.toLowerCase()))

	if (state.loading) return <EmptyState title="Loading students" description="Retrieving student records from the server." />
	if (state.error && !students.length) return <EmptyState title="Unable to load students" description={state.error} actionLabel="Try again" onAction={loadStudents} />
	const today = new Date().toISOString().slice(0, 10)

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8">
			<CardHeader className="mb-0 flex-col sm:flex-row sm:items-center">
				<div>
					<Badge tone="info">Admin workspace</Badge>
					<CardTitle className="mt-3 text-3xl">Students</CardTitle>
					<CardDescription className="mt-2 max-w-2xl text-base">Manage student records, enrollment, guardians, and result delivery preferences.</CardDescription>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button variant="outline" onClick={() => setPermissionModal(true)}>Allow teachers to add</Button>
					<Button onClick={() => { setForm({ ...initialForm, admissionDate: today, enrollmentDate: today }); setModal(true) }}><Plus className="h-4 w-4" /> Add student</Button>
				</div>
			</CardHeader>
		</Card>
		{setupIncomplete ? 
		<Card className="border-amber-300/60 bg-amber-50/70 p-6 dark:bg-amber-950/20">
			<CardTitle className="text-base">School setup incomplete</CardTitle>
			<CardDescription className="mt-1">Create an academic year and at least one class in School Setup before enrolling students.</CardDescription>
		</Card> : null}
		<Card className="p-4 sm:p-6">
			<Input aria-label="Search students" placeholder="Search by student ID, name, or class..." value={search} onChange={(event) => setSearch(event.target.value)} icon={<Search className="h-4 w-4" />} />
		</Card>
		<Card className="overflow-hidden p-0"><div className="overflow-x-auto">
			<table className="w-full min-w-[760px] text-left text-sm">
				<thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]">
					<tr>
						<th className="px-6 py-4">Student ID</th>
						<th className="px-6 py-4">Student name</th>
						<th className="px-6 py-4">Gender</th>
						<th className="px-6 py-4">Class</th>
						<th className="px-6 py-4">Results sent via</th>
						<th className="px-6 py-4">Status</th>
						<th className="px-6 py-4 text-right">Actions</th>
					</tr>
				</thead>
				<tbody className="divide-y divide-[var(--border)]">{filteredStudents.map((student) => 
					<tr key={student.id}>
						<td className="px-6 py-4 font-semibold">{student.student_id}</td>
						<td className="px-6 py-4">{[student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ')}</td>
						<td className="px-6 py-4 capitalize">{student.gender}</td>
						<td className="px-6 py-4">{student.class_name || 'Not enrolled'}</td>
						<td className="px-6 py-4"><Badge tone={student.result_delivery_channel ? 'info' : 'neutral'}>{student.result_delivery_channel || 'Not configured'}</Badge>{student.result_guardian_name ? <div className="mt-1 text-xs text-[var(--text-muted)]">{student.result_guardian_name}</div> : null}</td>
						<td className="px-6 py-4"><Badge tone={student.enrollment_status === 'active' ? 'success' : 'neutral'}>{student.enrollment_status}</Badge></td>
						<td className="px-6 py-4"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => openDetails(student)}><Eye className="h-4 w-4" /> View</Button><Button variant="outline" size="sm" onClick={async () => { try { const response = await http.get(`/admin/students/${student.id}`); editStudent(response.data?.data) } catch (error) { setState((current) => ({ ...current, error: errorText(error, 'Unable to load student details.') })) } }}><Edit3 className="h-4 w-4" /> Edit</Button></div></td>
					</tr>)}</tbody></table></div>{!filteredStudents.length ? <EmptyState title="No students registered yet" description={students.length ? 'Try a different search.' : 'Create the first student record from the frontend.'} actionLabel={!students.length && !setupIncomplete ? 'Add first student' : undefined} onAction={() => setModal(true)} /> : null}

		</Card>
		<Modal open={modal} onClose={() => { setModal(false); setEditingStudentId(null); setState((current) => ({ ...current, error: '' })) }} title={editingStudentId ? 'Edit student' : 'Add student'} description={editingStudentId ? 'Update this student\'s personal details, enrollment, and result delivery contact.' : 'Create the student, admission, enrollment, and optional guardian records together.'} footer={<><Button variant="outline" onClick={() => setModal(false)}>Cancel</Button><Button form="student-form" type="submit" disabled={setupIncomplete} loading={state.saving}>{editingStudentId ? 'Update student' : 'Save student'}</Button></>}> 
			<form id="student-form" className="max-h-[70vh] space-y-5 overflow-y-auto pr-1" onSubmit={saveStudent}>{state.error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}<div><h3 className="mb-3 font-semibold">{editingStudentId ? 'Edit student information' : 'Student information'}</h3><div className="grid gap-4 sm:grid-cols-2"><Input label="First name" name="firstName" value={form.firstName} onChange={updateForm} required /><Input label="Middle name" name="middleName" value={form.middleName} onChange={updateForm} />
				<Input label="Last name" name="lastName" value={form.lastName} onChange={updateForm} required />
				<Input label="Date of birth" name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={updateForm} required />
				<Select label="Gender" name="gender" value={form.gender} onChange={updateForm} required>
					<option value="male">Male</option><option value="female">Female</option>
				</Select><Input label="Student ID / admission number" name="studentId" value={form.studentId} onChange={updateForm} placeholder="STU001" required /><Input label="Admission date" name="admissionDate" type="date" value={form.admissionDate} onChange={updateForm} required /></div></div><div><h3 className="mb-3 font-semibold">Enrollment</h3><div className="grid gap-4 sm:grid-cols-2"><Select label="Academic year" name="academicYearId" value={form.academicYearId} onChange={updateForm} required><option value="">Select year</option>{options.academicYears.map((year) => <option key={year.id} value={year.id}>{year.year_label}</option>)}</Select><Select label="Class" name="classGroupId" value={form.classGroupId} onChange={updateForm} required><option value="">Select class</option>{options.classes.filter((item) => !form.academicYearId || item.academic_year_id === form.academicYearId).map((item) => <option key={item.id} value={item.id}>{item.class_name} ({item.academic_year})</option>)}</Select><Input label="Enrollment date" name="enrollmentDate" type="date" value={form.enrollmentDate} onChange={updateForm} required /><Select label="Status" name="enrollmentStatus" value={form.enrollmentStatus} onChange={updateForm}><option value="active">Active</option><option value="suspended">Suspended</option></Select></div></div><div><h3 className="mb-3 font-semibold">Primary guardian <span className="font-normal text-[var(--text-muted)]">(optional)</span></h3><div className="grid gap-4 sm:grid-cols-2"><Input label="First name" name="guardian.firstName" value={form.guardian.firstName} onChange={updateForm} /><Input label="Last name" name="guardian.lastName" value={form.guardian.lastName} onChange={updateForm} /><Select label="Relationship" name="guardian.relationshipType" value={form.guardian.relationshipType} onChange={updateForm}><option value="">Select relationship</option><option value="mother">Mother</option><option value="father">Father</option><option value="guardian">Guardian</option><option value="sponsor">Sponsor</option><option value="other">Other</option></Select><Select label="Preferred result delivery" name="guardian.preferredChannel" value={form.guardian.preferredChannel} onChange={updateForm}><option value="whatsapp">WhatsApp</option><option value="sms">SMS</option><option value="email">Email</option></Select><Input label="Phone" name="guardian.phone" value={form.guardian.phone} onChange={updateForm} /><Input label="Email" name="guardian.email" type="email" value={form.guardian.email} onChange={updateForm} /></div></div></form>
		</Modal>
		<Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `${detail.student.first_name} ${detail.student.last_name}` : 'Student details'} description={detail ? `Student ID: ${detail.student.student_id}` : ''}>{detail ? <div className="space-y-5 text-sm"><div><h3 className="mb-2 font-semibold">Academic history</h3>{detail.history.length ? detail.history.map((item) => <div key={item.id} className="border-b border-[var(--border)] py-2"><strong>{item.academic_year}</strong> · {item.class_name} · {item.form_name}{item.stream_name ? ` · ${item.stream_name}` : ''}</div>) : <p className="text-[var(--text-muted)]">No enrollment history.</p>}</div><div><h3 className="mb-2 font-semibold">Guardians</h3>{detail.guardians.length ? detail.guardians.map((guardian) => <div key={guardian.id} className="border-b border-[var(--border)] py-2">{guardian.first_name} {guardian.last_name} · {guardian.relationship_type} · {guardian.preferred_channel || 'No channel'}</div>) : <p className="text-[var(--text-muted)]">No guardians recorded.</p>}</div></div> : null}</Modal>
		<Modal open={permissionModal} onClose={() => setPermissionModal(false)} title="Allow teachers to add students" description="Choose whether every teacher or only selected teachers may create student records." footer={<><Button variant="outline" onClick={() => setPermissionModal(false)}>Cancel</Button><Button loading={state.permissionsSaving} onClick={saveTeacherPermissions}>Save permissions</Button></>}><label className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-3 text-sm font-semibold"><input type="checkbox" checked={teacherPermissions.allowAllTeachers} onChange={(event) => setTeacherPermissions((current) => ({ ...current, allowAllTeachers: event.target.checked }))} />Allow all teachers</label>{!teacherPermissions.allowAllTeachers ? <><Input placeholder="Search teachers..." value={permissionSearch} onChange={(event) => setPermissionSearch(event.target.value)} /> <div className="max-h-64 divide-y divide-[var(--border)] overflow-y-auto">{visiblePermissionTeachers.map((teacher) => <label className="flex items-center justify-between gap-3 py-3 text-sm" key={teacher.id}><span>{teacher.first_name} {teacher.last_name}<small className="ml-2 text-[var(--text-muted)]">{teacher.employee_number}</small></span><input type="checkbox" checked={teacher.allowed} onChange={(event) => setTeacherPermissions((current) => ({ ...current, teachers: current.teachers.map((item) => item.id === teacher.id ? { ...item, allowed: event.target.checked } : item) }))} /></label>)}{!visiblePermissionTeachers.length ? <p className="py-4 text-sm text-[var(--text-muted)]">No teachers found.</p> : null}</div></> : <p className="text-sm text-[var(--text-muted)]">Every active teacher will see the Add Student tab.</p>}</Modal>
	</div>
}