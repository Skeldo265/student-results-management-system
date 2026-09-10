import { useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, Search, ShieldOff } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'

const emptyForm = { academicYearId: '', formLevelId: '', streamId: '', className: '', classCode: '', capacity: '', isActive: true }
const emptySetup = { yearLabel: '', startDate: '', endDate: '', formName: '', formCode: '', sortOrder: 0, streamName: '', streamCode: '' }

function errorMessage(error) {
	return error.response?.data?.message ?? 'Unable to complete this class action.'
}

export function AdminClasses() {
	 const [state, setState] = useState({ loading: true, error: '', data: null })
	 const [search, setSearch] = useState('')
	 const [yearFilter, setYearFilter] = useState('')
	 const [modal, setModal] = useState({ open: false, classItem: null })
	 const [form, setForm] = useState(emptyForm)
	 const [saving, setSaving] = useState(false)
	 const [actionError, setActionError] = useState('')
	 const [setup, setSetup] = useState(emptySetup)
	 const [setupSaving, setSetupSaving] = useState('')

	 async function loadClasses() {
		 setState((current) => ({ ...current, loading: true, error: '' }))
		 try {
			 const response = await http.get('/admin/classes')
			 const data = response.data?.data ?? {}
			 setState({ loading: false, error: '', data })
			 setYearFilter((current) => current || data.academicYears?.find((year) => year.is_current)?.id || '')
		 } catch (error) {
			 setState({ loading: false, error: errorMessage(error), data: null })
		 }
	 }

	 useEffect(() => {
		 loadClasses()
	 }, [])

	 const data = state.data ?? { academicYears: [], formLevels: [], streams: [], classes: [], hasAcademicYear: false }
	 const filteredClasses = useMemo(() => {
		 const query = search.trim().toLowerCase()
		 return data.classes.filter((classItem) => {
			 const matchesYear = !yearFilter || classItem.academic_year_id === yearFilter
			 const matchesSearch = !query || [classItem.class_name, classItem.class_code, classItem.form_name, classItem.stream_name]
				 .filter(Boolean)
				 .some((value) => String(value).toLowerCase().includes(query))
			 return matchesYear && matchesSearch
		 })
	 }, [data.classes, search, yearFilter])

	 function openCreate() {
		 setActionError('')
		 setForm({ ...emptyForm, academicYearId: yearFilter || data.academicYears.find((year) => year.is_current)?.id || '' })
		 setModal({ open: true, classItem: null })
	 }

	 function openEdit(classItem) {
		 setActionError('')
		 setForm({
			 academicYearId: classItem.academic_year_id,
			 formLevelId: classItem.form_level_id,
			 streamId: classItem.stream_id ?? '',
			 className: classItem.class_name,
			 classCode: classItem.class_code,
			 capacity: classItem.capacity ?? '',
			 isActive: classItem.is_active,
		 })
		 setModal({ open: true, classItem })
	 }

	 function updateForm(event) {
		 const { name, value, type, checked } = event.target
		 setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
	 }

	 function updateSetup(event) {
		 const { name, value } = event.target
		 setSetup((current) => ({ ...current, [name]: value }))
	 }

	 async function createSetupResource(event, resource, payload, resetFields) {
		 event.preventDefault()
		 setSetupSaving(resource)
		 setActionError('')
		 try {
			 await http.post(`/admin/${resource}`, payload)
			 setSetup((current) => ({ ...current, ...resetFields }))
			 await loadClasses()
		 } catch (error) {
			 setActionError(errorMessage(error))
		 } finally {
			 setSetupSaving('')
		 }
	 }

	 async function saveClass(event) {
		 event.preventDefault()
		 setSaving(true)
		 setActionError('')
		 try {
			 const payload = { ...form, capacity: form.capacity === '' ? null : Number(form.capacity) }
			 if (modal.classItem) await http.patch(`/admin/classes/${modal.classItem.id}`, payload)
			 else await http.post('/admin/classes', payload)
			 setModal({ open: false, classItem: null })
			 await loadClasses()
		 } catch (error) {
			 setActionError(errorMessage(error))
		 } finally {
			 setSaving(false)
		 }
	 }

	 async function deactivate(classItem) {
		 if (!window.confirm(`Deactivate ${classItem.class_name}? Historical enrollment records will be retained.`)) return
		 try {
			 await http.post(`/admin/classes/${classItem.id}/deactivate`)
			 await loadClasses()
		 } catch (error) {
			 setState((current) => ({ ...current, error: errorMessage(error) }))
		 }
	 }

	 if (state.loading) return <EmptyState title="Loading classes" description="Retrieving class groups and enrollment from the server." />
	 if (state.error) return <EmptyState title="Unable to load classes" description={state.error} actionLabel="Try again" onAction={loadClasses} />

	 return (
		 <div className="space-y-6">
			 <Card className="p-6 sm:p-8">
				 <CardHeader className="mb-0 flex-col sm:flex-row sm:items-center">
					 <div>
						 <Badge tone="info">Admin workspace</Badge>
						 <CardTitle className="mt-3 text-3xl">Classes</CardTitle>
						 <CardDescription className="mt-2 max-w-2xl text-base">Manage the school's forms, streams, and class groups.</CardDescription>
					 </div>
					 <Button onClick={openCreate} disabled={!data.hasAcademicYear}>
						 <Plus className="h-4 w-4" /> Add class
					 </Button>
				 </CardHeader>
			 </Card>

			 <Card className="p-6 sm:p-8">
				 <CardHeader className="mb-5">
					 <div>
						 <Badge tone="success">School setup</Badge>
						 <CardTitle className="mt-3 text-2xl">Build your academic structure</CardTitle>
						 <CardDescription className="mt-2">These records are created here and saved to the school's database. Empty setup data is valid.</CardDescription>
					 </div>
				 </CardHeader>
				 {actionError ? <p className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{actionError}</p> : null}
				 <div className="grid gap-5 lg:grid-cols-3">
					 <form className="space-y-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={(event) => createSetupResource(event, 'academic-years', { yearLabel: setup.yearLabel, startDate: setup.startDate, endDate: setup.endDate }, { yearLabel: '', startDate: '', endDate: '' })}>
						 <div><h3 className="font-semibold">Academic year</h3><p className="text-sm text-[var(--text-muted)]">{data.academicYears.length} created</p></div>
						 <Input label="Year label" name="yearLabel" value={setup.yearLabel} onChange={updateSetup} placeholder="2026/2027" required />
						 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"><Input label="Start date" name="startDate" type="date" value={setup.startDate} onChange={updateSetup} required /><Input label="End date" name="endDate" type="date" value={setup.endDate} onChange={updateSetup} required /></div>
						 <Button type="submit" loading={setupSaving === 'academic-years'}><Plus className="h-4 w-4" /> Save academic year</Button>
					 </form>
					 <form className="space-y-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={(event) => createSetupResource(event, 'form-levels', { formName: setup.formName, formCode: setup.formCode, sortOrder: Number(setup.sortOrder) }, { formName: '', formCode: '', sortOrder: 0 })}>
						 <div><h3 className="font-semibold">Form level</h3><p className="text-sm text-[var(--text-muted)]">{data.formLevels.length} created</p></div>
						 <Input label="Form name" name="formName" value={setup.formName} onChange={updateSetup} placeholder="Form 1" required />
						 <Input label="Form code" name="formCode" value={setup.formCode} onChange={updateSetup} placeholder="FORM-1" hint="Optional; generated from the name." />
						 <Input label="Display order" name="sortOrder" type="number" min="0" value={setup.sortOrder} onChange={updateSetup} />
						 <Button type="submit" loading={setupSaving === 'form-levels'}><Plus className="h-4 w-4" /> Save form level</Button>
					 </form>
					 <form className="space-y-3 rounded-2xl border border-[var(--border)] p-4" onSubmit={(event) => createSetupResource(event, 'streams', { streamName: setup.streamName, streamCode: setup.streamCode }, { streamName: '', streamCode: '' })}>
						 <div><h3 className="font-semibold">Stream</h3><p className="text-sm text-[var(--text-muted)]">{data.streams.length} created</p></div>
						 <Input label="Stream name" name="streamName" value={setup.streamName} onChange={updateSetup} placeholder="A" required />
						 <Input label="Stream code" name="streamCode" value={setup.streamCode} onChange={updateSetup} placeholder="A" hint="Optional; generated from the name." />
						 <Button type="submit" loading={setupSaving === 'streams'}><Plus className="h-4 w-4" /> Save stream</Button>
					 </form>
				 </div>
			 </Card>

			 {!data.hasAcademicYear ? (
				 <Card className="border-amber-300/60 bg-amber-50/70 p-6 dark:bg-amber-950/20">
					 <div className="flex gap-4">
						 <ShieldOff className="mt-1 h-5 w-5 shrink-0 text-amber-700" />
						 <div>
							 <CardTitle className="text-base">No academic year configured</CardTitle>
							 <CardDescription className="mt-1">Create an academic year before creating class groups.</CardDescription>
						 </div>
					 </div>
				 </Card>
			 ) : null}

			 <Card className="p-4 sm:p-6">
				 <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
					 <Input aria-label="Search classes" placeholder="Search classes..." value={search} onChange={(event) => setSearch(event.target.value)} icon={<Search className="h-4 w-4" />} />
					 <Select aria-label="Academic year" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
						 <option value="">All academic years</option>
						 {data.academicYears.map((year) => <option key={year.id} value={year.id}>{year.year_label}{year.is_current ? ' (Current)' : ''}</option>)}
					 </Select>
				 </div>
			 </Card>

			 <Card className="overflow-hidden p-0">
				 <div className="overflow-x-auto">
					 <table className="w-full min-w-[820px] text-left text-sm">
						 <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--text-muted)]">
							 <tr><th className="px-6 py-4 font-semibold">Class</th><th className="px-6 py-4 font-semibold">Form</th><th className="px-6 py-4 font-semibold">Academic year</th><th className="px-6 py-4 font-semibold">Students</th><th className="px-6 py-4 font-semibold">Capacity</th><th className="px-6 py-4 font-semibold">Status</th><th className="px-6 py-4 text-right font-semibold">Actions</th></tr>
						 </thead>
						 <tbody className="divide-y divide-[var(--border)]">
							 {filteredClasses.map((classItem) => {
								 const capacity = classItem.capacity ?? 'Unlimited'
								 const available = classItem.capacity == null ? 'Unlimited' : Math.max(Number(classItem.capacity) - Number(classItem.student_count), 0)
								 return <tr key={classItem.id} className="hover:bg-[var(--surface-muted)]/60">
									 <td className="px-6 py-4"><div className="font-semibold">{classItem.class_name}</div><div className="text-xs text-[var(--text-muted)]">{classItem.class_code}{classItem.stream_name ? ` · ${classItem.stream_name}` : ''}</div></td>
									 <td className="px-6 py-4">{classItem.form_name}</td><td className="px-6 py-4">{classItem.academic_year}</td>
									 <td className="px-6 py-4 font-medium">{classItem.student_count}</td><td className="px-6 py-4">{capacity}<div className="text-xs text-[var(--text-muted)]">{available} available</div></td>
									 <td className="px-6 py-4"><Badge tone={classItem.is_active ? 'success' : 'neutral'}>{classItem.is_active ? 'Active' : 'Inactive'}</Badge></td>
									 <td className="px-6 py-4"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => openEdit(classItem)}><Edit3 className="h-4 w-4" /> Edit</Button>{classItem.is_active ? <Button variant="ghost" size="sm" onClick={() => deactivate(classItem)}><ShieldOff className="h-4 w-4" /> Deactivate</Button> : null}</div></td>
								 </tr>
							 })}
						 </tbody>
					 </table>
				 </div>
				 {!filteredClasses.length ? <EmptyState title="No classes found" description="Try a different search or academic year filter." /> : null}
			 </Card>

			 <Modal open={modal.open} onClose={() => setModal({ open: false, classItem: null })} title={modal.classItem ? 'Edit class' : 'Add class'} description="Set the class group details used for enrollment and reporting." footer={<><Button variant="outline" onClick={() => setModal({ open: false, classItem: null })}>Cancel</Button><Button form="class-form" type="submit" loading={saving}>{modal.classItem ? 'Save changes' : 'Create class'}</Button></>}>
				 <form id="class-form" className="space-y-4" onSubmit={saveClass}>
					 {actionError ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{actionError}</p> : null}
					 <div className="grid gap-4 sm:grid-cols-2"><Select label="Academic year" name="academicYearId" value={form.academicYearId} onChange={updateForm} required><option value="" disabled>Select year</option>{data.academicYears.map((year) => <option key={year.id} value={year.id}>{year.year_label}</option>)}</Select><Select label="Form level" name="formLevelId" value={form.formLevelId} onChange={updateForm} required><option value="" disabled>Select form</option>{data.formLevels.map((level) => <option key={level.id} value={level.id}>{level.form_name}</option>)}</Select></div>
					 <div className="grid gap-4 sm:grid-cols-2"><Input label="Class / stream name" name="className" value={form.className} onChange={updateForm} placeholder="Form 1A" required /><Input label="Class code" name="classCode" value={form.classCode} onChange={updateForm} placeholder="FORM-1A" hint="Leave blank to generate it from the name." /></div>
					 <div className="grid gap-4 sm:grid-cols-2"><Select label="Stream" name="streamId" value={form.streamId} onChange={updateForm}><option value="">No stream</option>{data.streams.map((stream) => <option key={stream.id} value={stream.id}>{stream.stream_name}</option>)}</Select><Input label="Capacity" name="capacity" type="number" min="1" value={form.capacity} onChange={updateForm} placeholder="40" /></div>
					 <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" name="isActive" checked={form.isActive} onChange={updateForm} className="h-4 w-4 accent-[var(--brand)]" /> Active class group</label>
				 </form>
			 </Modal>
		 </div>
	 )
 }