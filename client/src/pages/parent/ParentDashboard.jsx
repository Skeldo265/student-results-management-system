import { Bell, BookOpen, Download, GraduationCap, School, TrendingUp, Users } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { Badge } from '../../components/ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { QuickActions } from '../../components/dashboard/QuickActions'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { StatCard } from '../../components/dashboard/StatCard'
import { Select } from '../../components/ui/Select'

const stats = [
  { label: 'Average Score', value: '78%', icon: TrendingUp, change: '+3%', tone: 'success', subtext: 'Current academic average' },
  { label: 'Overall Grade', value: 'B+', icon: BookOpen, change: 'Good standing', tone: 'success', subtext: 'Latest grade summary' },
  { label: 'Class Position', value: '6th', icon: GraduationCap, change: 'Out of 42', tone: 'info', subtext: 'Position in class' },
  { label: 'Number of Subjects', value: '8', icon: Users, change: 'All active', tone: 'neutral', subtext: 'Subjects being monitored' },
]

const children = [
  { value: 'amina', label: 'Amina Hassan - Form 3 Science' },
  { value: 'joshua', label: 'Joshua Hassan - Form 1 Blue' },
]

const latestResults = [
  { subject: 'Mathematics', marks: 84, grade: 'A', position: '2nd', tone: 'success' },
  { subject: 'English', marks: 76, grade: 'B+', position: '6th', tone: 'info' },
  { subject: 'Biology', marks: 71, grade: 'B', position: '9th', tone: 'neutral' },
  { subject: 'Chemistry', marks: 69, grade: 'B-', position: 'Needs support', tone: 'warning' },
  { subject: 'History', marks: 88, grade: 'A-', position: '1st', tone: 'success' },
]

const notifications = [
  { icon: Bell, description: 'Results published for the current term', time: 'Today, 10:15', badge: 'Result', badgeTone: 'success' },
  { icon: School, description: 'Mid-term examination scheduled next week', time: 'Today, 08:30', badge: 'Exam', badgeTone: 'warning' },
  { icon: BookOpen, description: 'School announcement shared in the parent portal', time: 'Yesterday, 14:50', badge: 'Notice', badgeTone: 'info' },
]

const quickActions = [
  { label: 'View Results', to: '/parent/results', icon: GraduationCap, description: 'Open the latest report card and subject marks.' },
  { label: 'Download Result', to: '/parent/results', icon: Download, description: 'Download the report card when you need a copy.' },
  { label: 'View Notifications', to: '/parent/notifications', icon: Bell, description: 'Read school notices and result alerts.' },
  { label: 'Student Performance', to: '/parent/performance', icon: TrendingUp, description: 'Review progress, averages, and trend direction.' },
]

export function ParentDashboard() {
  const user = useAppStore((state) => state.user)
  const schoolName = useAppStore((state) => state.schoolName)

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            <Badge tone="info">Parent dashboard</Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">Parent Dashboard</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
                Welcome back, {user?.name ?? 'Parent'}. Track your child’s academic progress, announcements, and published results from one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-[var(--text-muted)]">
              <span className="rounded-full border border-[var(--border)] px-3 py-1.5">School: {schoolName || 'Not configured'}</span>
              <span className="rounded-full border border-[var(--border)] px-3 py-1.5">Academic year: 2026/2027</span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">
              {user?.name
                ? user.name
                    .split(' ')
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join('')
                : 'PR'}
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">{user?.name ?? 'Parent Name'}</p>
              <p className="text-xs text-[var(--text-muted)]">{user?.role ?? 'parent'}</p>
            </div>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Child information</CardTitle>
              <CardDescription>Switch between children and review their academic profile</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-4">
            <Select label="Select child" options={children} defaultValue="amina" />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Student name</p>
                <p className="mt-2 text-xl font-semibold text-[var(--text)]">Amina Hassan</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Student ID</p>
                <p className="mt-2 text-xl font-semibold text-[var(--text)]">SRMS-2026-0142</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Class</p>
                <p className="mt-2 text-xl font-semibold text-[var(--text)]">Form 3 Science</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Academic year</p>
                <p className="mt-2 text-xl font-semibold text-[var(--text)]">2026/2027</p>
              </div>
            </div>
          </div>
        </Card>

        <RecentActivity title="Notifications" description="Important updates from school and the results portal" activities={notifications} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Latest results</CardTitle>
              <CardDescription>Subject marks and the current standing for this child</CardDescription>
            </div>
          </CardHeader>

          <div className="overflow-x-auto rounded-3xl border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-left">
              <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Marks</th>
                  <th className="px-5 py-4">Grade</th>
                  <th className="px-5 py-4">Position / status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-strong)]">
                {latestResults.map((result) => (
                  <tr key={result.subject} className="transition hover:bg-black/3 dark:hover:bg-white/3">
                    <td className="px-5 py-4 font-medium text-[var(--text)]">{result.subject}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{result.marks}</td>
                    <td className="px-5 py-4"><Badge tone={result.tone}>{result.grade}</Badge></td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{result.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <CardHeader>
              <div>
                <CardTitle>Performance overview</CardTitle>
                <CardDescription>Compare the current average with the previous term</CardDescription>
              </div>
            </CardHeader>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Current average</p>
                <p className="mt-2 text-3xl font-semibold text-[var(--text)]">78%</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Previous average</p>
                <p className="mt-2 text-3xl font-semibold text-[var(--text)]">75%</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Trend</p>
                <p className="mt-2 text-3xl font-semibold text-[var(--text)]">+3%</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {[
                { label: 'Current average', value: 78 },
                { label: 'Previous average', value: 75 },
              ].map((item) => (
                <div key={item.label} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[var(--text)]">{item.label}</span>
                    <span className="text-[var(--text-muted)]">{item.value}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-[var(--surface-muted)]">
                    <div className="h-3 rounded-full bg-gradient-to-r from-[var(--brand)] to-[var(--accent)]" style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <QuickActions title="Quick actions" description="Helpful shortcuts for parents" actions={quickActions} />
        </div>
      </section>
    </div>
  )
}