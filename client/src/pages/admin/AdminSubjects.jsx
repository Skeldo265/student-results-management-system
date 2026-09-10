import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'

export function AdminSubjects() {
	const [items, setItems] = useState([])
	const [form, setForm] = useState({ subjectCode: '', subjectName: '', shortName: '' })
	const [state, setState] = useState({ loading: true, error: '', saving: false })

	async function loadSubjects() {
		try {
			const response = await http.get('/admin/subjects')
			setItems(response.data?.data?.items ?? [])
			setState({ loading: false, error: '', saving: false })
		} catch (error) {
			setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load subjects.', saving: false })
		}
	}

	useEffect(() => { loadSubjects() }, [])

	async function saveSubject(event) {
		event.preventDefault()
		setState((current) => ({ ...current, saving: true, error: '' }))
		try {
			await http.post('/admin/subjects', form)
			setForm({ subjectCode: '', subjectName: '', shortName: '' })
			await loadSubjects()
		} catch (error) {
			setState((current) => ({ ...current, saving: false, error: error.response?.data?.message ?? 'Unable to create subject.' }))
		}
	}

	if (state.loading) return <EmptyState title="Loading subjects" description="Retrieving the subject catalogue from the server." />
	if (state.error && !items.length) return <EmptyState title="Unable to load subjects" description={state.error} actionLabel="Try again" onAction={loadSubjects} />

	return <div className="space-y-6">
		<Card className="p-6 sm:p-8"><CardHeader><div><Badge tone="info">Admin workspace</Badge><CardTitle className="mt-3 text-3xl">Subjects</CardTitle><CardDescription className="mt-2">Add the subjects your school teaches. The database starts empty and grows from this form.</CardDescription></div></CardHeader></Card>
		<Card className="p-6"><form className="grid gap-4 md:grid-cols-4 md:items-end" onSubmit={saveSubject}><Input label="Subject code" name="subjectCode" value={form.subjectCode} onChange={(event) => setForm({ ...form, subjectCode: event.target.value })} placeholder="MATH" required /><Input label="Subject name" name="subjectName" value={form.subjectName} onChange={(event) => setForm({ ...form, subjectName: event.target.value })} placeholder="Mathematics" required /><Input label="Short name" name="shortName" value={form.shortName} onChange={(event) => setForm({ ...form, shortName: event.target.value })} placeholder="Maths" /><Button type="submit" loading={state.saving}><Plus className="h-4 w-4" /> Add subject</Button></form>{state.error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p> : null}</Card>
		<Card className="overflow-hidden p-0"><table className="w-full text-left text-sm"><thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-6 py-4">Code</th><th className="px-6 py-4">Subject</th><th className="px-6 py-4">Short name</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{items.map((item) => <tr key={item.id}><td className="px-6 py-4 font-semibold">{item.subject_code}</td><td className="px-6 py-4">{item.subject_name}</td><td className="px-6 py-4">{item.short_name || '-'}</td></tr>)}</tbody></table>{!items.length ? <EmptyState title="No subjects have been created yet" description="Create your first subject above." /> : null}</Card>
	</div>
}