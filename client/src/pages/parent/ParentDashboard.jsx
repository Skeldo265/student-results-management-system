import { Bell, BookOpen, Download, GraduationCap, School, TrendingUp, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { http } from '../../api/http'
import { Badge } from '../../components/ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { QuickActions } from '../../components/dashboard/QuickActions'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { StatCard } from '../../components/dashboard/StatCard'
import { Select } from '../../components/ui/Select'

const quickActions = [
  { label: 'View Results', to: '/parent/results', icon: GraduationCap, description: 'Open the latest report card and subject marks.' },
  { label: 'Download Result', to: '/parent/results', icon: Download, description: 'Download the report card when you need a copy.' },
  { label: 'View Notifications', to: '/parent/notifications', icon: Bell, description: 'Read school notices and result alerts.' },
  { label: 'Student Performance', to: '/parent/performance', icon: TrendingUp, description: 'Review progress, averages, and trend direction.' },
]

function notificationIcon(badge) { return badge === 'Exam' ? School : badge === 'Result' ? Bell : BookOpen }

export function ParentDashboard() {
  const user = useAppStore((state) => state.user)
  const [dashboard, setDashboard] = useState(null)
  const [selectedChildId, setSelectedChildId] = useState('')
  const [state, setState] = useState({ loading: true, error: '' })

  async function loadDashboard(studentId = selectedChildId) {
    setState({ loading: true, error: '' })
    try {
      const response = await http.get('/parent/dashboard', { params: studentId ? { studentId } : {} })
      const data = response.data?.data
      setDashboard(data)
      setSelectedChildId(data?.selectedChild?.id || data?.children?.[0]?.id || '')
      setState({ loading: false, error: '' })
    } catch (error) { setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your parent dashboard.' }) }
  }

  useEffect(() => {
    let isMounted = true
    http.get('/parent/dashboard').then((response) => {
      if (!isMounted) return
      const data = response.data?.data
      setDashboard(data)
      setSelectedChildId(data?.selectedChild?.id || data?.children?.[0]?.id || '')
      setState({ loading: false, error: '' })
    }).catch((error) => {
      if (isMounted) setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load your parent dashboard.' })
    })
    return () => { isMounted = false }
  }, [])

  if (state.loading) return <EmptyState title="Loading parent dashboard" description="Retrieving your children and academic updates." />
  if (state.error) return <EmptyState title="Unable to load parent dashboard" description={state.error} actionLabel="Try again" onAction={() => loadDashboard()} />

  const stats = dashboard?.stats ?? {}
  const performance = dashboard?.performance ?? { currentAverage: 0, previousAverage: 0, trend: 0 }
  const children = dashboard?.children ?? []
  const activities = (dashboard?.notifications ?? []).map((item) => ({ ...item, time: item.time ? new Date(item.time).toLocaleString() : '-', icon: notificationIcon(item.badge) }))
  const initials = (user?.name || 'Parent').split(' ').map((part) => part[0]).slice(0, 2).join('')

  return <div className="space-y-6">
    <Card className="p-6 sm:p-8"><div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between"><div className="space-y-3"><Badge tone="info">Parent dashboard</Badge><h1 className="text-3xl font-semibold tracking-tight">Parent Dashboard</h1><p className="max-w-2xl text-sm leading-7 text-[var(--text-muted)]">Welcome back, {user?.name ?? 'Parent'}. Track your child&apos;s academic progress, announcements, and published results.</p><div className="flex flex-wrap gap-3 text-sm text-[var(--text-muted)]"><span className="rounded-full border border-[var(--border)] px-3 py-1.5">School: {dashboard?.school?.name || 'Not configured'}</span><span className="rounded-full border border-[var(--border)] px-3 py-1.5">Academic year: {dashboard?.academicYear || 'Not available'}</span></div></div><div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">{initials}</div><div><p className="text-sm font-semibold">{user?.name ?? 'Parent'}</p><p className="text-xs text-[var(--text-muted)]">{user?.role ?? 'parent'}</p></div></div></div></Card>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Average Score" value={`${stats.averageScore ?? 0}%`} icon={TrendingUp} change={`${performance.trend >= 0 ? '+' : ''}${performance.trend}%`} tone="success" subtext="Latest published average" /><StatCard label="Overall Grade" value={stats.overallGrade || '-'} icon={BookOpen} change="Published result" tone="success" subtext="Latest grade summary" /><StatCard label="Class Position" value={stats.classPosition || '-'} icon={GraduationCap} change={`Out of ${stats.classSize || 0}`} tone="info" subtext="Position in class" /><StatCard label="Number of Subjects" value={stats.subjectCount ?? 0} icon={Users} change="Published" tone="neutral" subtext="Subjects in latest result" /></section>
    <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]"><Card className="p-5"><CardHeader><div><CardTitle>Child information</CardTitle><CardDescription>Switch between children and review their academic profile</CardDescription></div></CardHeader><Select label="Select child" value={selectedChildId} onChange={(event) => { setSelectedChildId(event.target.value); loadDashboard(event.target.value) }}>{children.map((item) => <option key={item.id} value={item.id}>{item.student_name} - {item.class_name || 'Class not assigned'}</option>)}</Select>{dashboard?.selectedChild ? <div className="mt-4 grid gap-4 sm:grid-cols-2">{[['Student name', dashboard.selectedChild.student_name], ['Student ID', dashboard.selectedChild.student_id || '-'], ['Class', dashboard.selectedChild.class_name || '-'], ['Academic year', dashboard.selectedChild.academic_year || dashboard.academicYear || '-']].map(([label, value]) => <div className="rounded-3xl bg-[var(--surface-muted)] p-4" key={label}><p className="text-sm text-[var(--text-muted)]">{label}</p><p className="mt-2 text-xl font-semibold">{value}</p></div>)}</div> : <EmptyState title="No children linked" description="Your school has not linked any student records to this parent account yet." />}</Card><RecentActivity title="Notifications" description="Important updates from school and the results portal" activities={activities} /></section>
    <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]"><Card className="p-5"><CardHeader><div><CardTitle>Latest results</CardTitle><CardDescription>Subject marks and the current standing for this child</CardDescription></div></CardHeader>{dashboard?.latestResults?.length ? <div className="overflow-x-auto rounded-3xl border border-[var(--border)]"><table className="min-w-full text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs uppercase text-[var(--text-muted)]"><tr><th className="px-5 py-4">Subject</th><th className="px-5 py-4">Marks</th><th className="px-5 py-4">Grade</th><th className="px-5 py-4">Position</th></tr></thead><tbody className="divide-y divide-[var(--border)]">{dashboard.latestResults.map((result) => <tr key={result.subject}><td className="px-5 py-4 font-medium">{result.subject}</td><td className="px-5 py-4">{result.marks}</td><td className="px-5 py-4"><Badge tone="info">{result.grade}</Badge></td><td className="px-5 py-4 text-[var(--text-muted)]">{result.position}</td></tr>)}</tbody></table></div> : <EmptyState title="No published results yet" description="Published subject results for this child will appear here." />}</Card><div className="space-y-6"><Card className="p-5"><CardHeader><div><CardTitle>Performance overview</CardTitle><CardDescription>Compare the latest published averages</CardDescription></div></CardHeader><div className="grid gap-4 sm:grid-cols-3">{[['Current average', performance.currentAverage], ['Previous average', performance.previousAverage], ['Trend', `${performance.trend >= 0 ? '+' : ''}${performance.trend}`]].map(([label, value]) => <div className="rounded-3xl bg-[var(--surface-muted)] p-4" key={label}><p className="text-sm text-[var(--text-muted)]">{label}</p><p className="mt-2 text-3xl font-semibold">{value}%</p></div>)}</div></Card><QuickActions title="Quick actions" description="Helpful shortcuts for parents" actions={quickActions} /></div></section>
  </div>
}
