import { BarChart3, Bell, BookOpen, Download, GraduationCap, TrendingUp, Users } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { Badge } from '../../components/ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { QuickActions } from '../../components/dashboard/QuickActions'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { StatCard } from '../../components/dashboard/StatCard'

const stats = [
  { label: 'Current Class', value: 'Form 3 Science', icon: GraduationCap, change: 'Academic year 2026/2027', tone: 'info', subtext: 'Section and stream placement' },
  { label: 'Subjects', value: '8', icon: BookOpen, change: 'Core + electives', tone: 'neutral', subtext: 'Registered subject list' },
  { label: 'Average Score', value: '78%', icon: TrendingUp, change: '+4%', tone: 'success', subtext: 'Compared with previous term' },
  { label: 'Overall Grade', value: 'B+', icon: BarChart3, change: 'Good progress', tone: 'success', subtext: 'Current academic standing' },
]

const results = [
  { subject: 'Mathematics', marks: 84, grade: 'A', position: '2nd in class', tone: 'success' },
  { subject: 'English', marks: 76, grade: 'B+', position: 'Above average', tone: 'info' },
  { subject: 'Biology', marks: 71, grade: 'B', position: 'Satisfactory', tone: 'neutral' },
  { subject: 'Chemistry', marks: 69, grade: 'B-', position: 'Needs focus', tone: 'warning' },
  { subject: 'History', marks: 88, grade: 'A-', position: 'Best subject', tone: 'success' },
]

const recentResults = [
  { title: 'Mid-term Exam Term 2', detail: 'Published today with class ranking and subject averages.', time: 'Today, 10:15' },
  { title: 'Mathematics quiz', detail: 'Marks uploaded and verified by the subject teacher.', time: 'Yesterday, 17:20' },
  { title: 'Biology practical', detail: 'Practical assessment now visible in the results portal.', time: '2 days ago' },
]

const quickActions = [
  { label: 'View Results', to: '/student/results', icon: GraduationCap, description: 'Open your latest published score sheets.' },
  { label: 'View Performance', to: '/student/performance', icon: TrendingUp, description: 'Check progress across subjects and terms.' },
  { label: 'Download Result', to: '/student/results', icon: Download, description: 'Download a copy of your report when available.' },
  { label: 'View Notifications', to: '/student/notifications', icon: Bell, description: 'Read school updates and result alerts.' },
]

const activityItems = [
  { icon: GraduationCap, description: 'Form 3 Science term result published', time: 'Today, 10:15', badge: 'Result', badgeTone: 'success' },
  { icon: Bell, description: 'School notice sent about upcoming examinations', time: 'Today, 08:00', badge: 'Notice', badgeTone: 'info' },
  { icon: BookOpen, description: 'Revision materials shared for Mathematics and Chemistry', time: 'Yesterday, 15:10', badge: 'Study', badgeTone: 'warning' },
]

export function StudentDashboard() {
  const user = useAppStore((state) => state.user)
  const schoolName = useAppStore((state) => state.schoolName)

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            <Badge tone="info">Learner dashboard</Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">Student Dashboard</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
                Welcome back, {user?.name ?? 'Student'}. Keep an eye on results, performance trends, and upcoming examinations.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-[var(--text-muted)]">
              <span className="rounded-full border border-[var(--border)] px-3 py-1.5">Student ID: SRMS-2026-0142</span>
              <span className="rounded-full border border-[var(--border)] px-3 py-1.5">School: {schoolName || 'Not configured'}</span>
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
                : 'ST'}
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">{user?.name ?? 'Student Name'}</p>
              <p className="text-xs text-[var(--text-muted)]">{user?.role ?? 'student'}</p>
            </div>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Results overview</CardTitle>
              <CardDescription>Subject marks and current standing in each paper</CardDescription>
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
                {results.map((result) => (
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
                <CardTitle>Performance summary</CardTitle>
                <CardDescription>Simple overview of your current academic trend</CardDescription>
              </div>
            </CardHeader>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Overall average</p>
                <p className="mt-2 text-3xl font-semibold text-[var(--text)]">78%</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Best subject</p>
                <p className="mt-2 text-2xl font-semibold text-[var(--text)]">History</p>
              </div>
              <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Needs improvement</p>
                <p className="mt-2 text-2xl font-semibold text-[var(--text)]">Chemistry</p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {[
                { label: 'Mathematics', value: 84 },
                { label: 'English', value: 76 },
                { label: 'Biology', value: 71 },
                { label: 'Chemistry', value: 69 },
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

          <RecentActivity title="Recent results" description="Latest published examinations and result updates" activities={activityItems} />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <QuickActions title="Quick actions" description="Frequent student actions" actions={quickActions} />

        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Recently published results</CardTitle>
              <CardDescription>Short summary of the newest exam outcomes</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-4">
            {recentResults.map((result) => (
              <div key={result.title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-[var(--text)]">{result.title}</p>
                  <Badge tone="info">Published</Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{result.detail}</p>
                <p className="mt-3 text-xs text-[var(--text-muted)]">{result.time}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  )
}