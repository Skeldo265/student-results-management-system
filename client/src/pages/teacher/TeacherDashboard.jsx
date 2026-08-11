import { BookOpen, ClipboardCheck, GraduationCap, School, Sparkles, Users, Bell } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { QuickActions } from '../../components/dashboard/QuickActions'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { StatCard } from '../../components/dashboard/StatCard'

const schoolName = 'Bluecrest Secondary School'

const stats = [
  { label: 'My Classes', value: '8', icon: GraduationCap, change: '2 this term', tone: 'info', subtext: 'Assigned class groups' },
  { label: 'My Subjects', value: '5', icon: BookOpen, change: 'Stable', tone: 'success', subtext: 'Curriculum coverage' },
  { label: 'Pending Marks', value: '14', icon: ClipboardCheck, change: '4 urgent', tone: 'warning', subtext: 'Awaiting submission' },
  { label: 'Published Results', value: '21', icon: Sparkles, change: '+3', tone: 'success', subtext: 'Released this term' },
]

const classes = [
  { className: 'Form 1 Blue', students: 42, subject: 'Mathematics', year: '2026/2027', action: 'Open class' },
  { className: 'Form 2 Gold', students: 39, subject: 'Physics', year: '2026/2027', action: 'Open class' },
  { className: 'Form 3 Science', students: 44, subject: 'Chemistry', year: '2026/2027', action: 'Open class' },
  { className: 'Form 4 North', students: 36, subject: 'Biology', year: '2026/2027', action: 'Open class' },
]

const pendingTasks = [
  { title: 'Enter marks', status: 'Pending', tone: 'warning', detail: 'Mathematics and English classes still need score entry.' },
  { title: 'Complete examination', status: 'In progress', tone: 'info', detail: 'Mid-term papers are scheduled for this week.' },
  { title: 'Review results', status: 'Waiting review', tone: 'neutral', detail: 'Two class result sheets are ready for checking.' },
  { title: 'Publish results', status: 'Ready', tone: 'success', detail: 'One class has passed final validation.' },
]

const recentExams = [
  { name: 'Form 3 Chemistry Test', subject: 'Chemistry', className: 'Form 3 Science', date: '2026-08-08', status: 'Published' },
  { name: 'Form 2 Maths Quiz', subject: 'Mathematics', className: 'Form 2 Gold', date: '2026-08-09', status: 'Marking' },
  { name: 'Form 4 Biology Paper', subject: 'Biology', className: 'Form 4 North', date: '2026-08-10', status: 'Scheduled' },
]

const quickActions = [
  { label: 'Enter Marks', to: '/teacher/marks', icon: ClipboardCheck, description: 'Open the marks entry workflow for assigned classes.' },
  { label: 'View Students', to: '/teacher/students', icon: Users, description: 'Inspect the learner list and class allocations.' },
  { label: 'Create Examination', to: '/teacher/examinations', icon: Sparkles, description: 'Set up a subject test or assessment schedule.' },
  { label: 'View Results', to: '/teacher/results', icon: School, description: 'Review published and pending result sheets.' },
]

const activityItems = [
  { icon: ClipboardCheck, description: 'Marks entry opened for Form 2 Gold Mathematics', time: 'Today, 07:40', badge: 'Assessment', badgeTone: 'warning' },
  { icon: Users, description: 'New student assigned to Form 3 Science', time: 'Today, 08:15', badge: 'Classwork', badgeTone: 'info' },
  { icon: Sparkles, description: 'Term test submitted for moderation', time: 'Yesterday, 15:20', badge: 'Review', badgeTone: 'success' },
  { icon: Bell, description: 'Results published for Form 4 Biology', time: 'Yesterday, 16:50', badge: 'Published', badgeTone: 'success' },
]

export function TeacherDashboard() {
  const user = useAppStore((state) => state.user)

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            <Badge tone="info">Teaching dashboard</Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">Teacher Dashboard</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
                Welcome back, {user?.name ?? 'Teacher'}. Keep classes, examinations, and mark entry moving smoothly across the school day.
              </p>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              School: <span className="font-semibold text-[var(--text)]">{schoolName}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">
              {user?.name
                ? user.name
                    .split(' ')
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join('')
                : 'TR'}
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">{user?.name ?? 'Teacher'}</p>
              <p className="text-xs text-[var(--text-muted)]">{user?.role ?? 'teacher'}</p>
            </div>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>My classes</CardTitle>
              <CardDescription>Current teaching assignments and class details</CardDescription>
            </div>
          </CardHeader>

          <div className="overflow-x-auto rounded-3xl border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-left">
              <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-4">Class</th>
                  <th className="px-5 py-4">Students</th>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Academic year</th>
                  <th className="px-5 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-strong)]">
                {classes.map((item) => (
                  <tr key={item.className} className="transition hover:bg-black/3 dark:hover:bg-white/3">
                    <td className="px-5 py-4 font-medium text-[var(--text)]">{item.className}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{item.students}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{item.subject}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{item.year}</td>
                    <td className="px-5 py-4 text-right">
                      <Button variant="ghost" size="sm" as="a" href="/teacher/classes">
                        {item.action}
                      </Button>
                    </td>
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
                <CardTitle>Pending tasks</CardTitle>
                <CardDescription>Teaching work that still needs attention</CardDescription>
              </div>
            </CardHeader>

            <div className="space-y-4">
              {pendingTasks.map((task) => (
                <div key={task.title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[var(--text)]">{task.title}</p>
                    <Badge tone={task.tone}>{task.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{task.detail}</p>
                </div>
              ))}
            </div>
          </Card>

          <QuickActions title="Quick actions" description="Fast access to teaching tools" actions={quickActions} />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Recent examinations</CardTitle>
              <CardDescription>Latest exams, classes, and publication progress</CardDescription>
            </div>
          </CardHeader>

          <div className="overflow-x-auto rounded-3xl border border-[var(--border)]">
            <table className="min-w-full divide-y divide-[var(--border)] text-left">
              <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-4">Examination</th>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Class</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-strong)]">
                {recentExams.map((exam) => (
                  <tr key={exam.name} className="transition hover:bg-black/3 dark:hover:bg-white/3">
                    <td className="px-5 py-4 font-medium text-[var(--text)]">{exam.name}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{exam.subject}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{exam.className}</td>
                    <td className="px-5 py-4 text-[var(--text-muted)]">{exam.date}</td>
                    <td className="px-5 py-4"><Badge tone={exam.status === 'Published' ? 'success' : exam.status === 'Marking' ? 'warning' : 'info'}>{exam.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <RecentActivity title="Teaching updates" description="Most recent actions from class and exam workflows" activities={activityItems} />
      </section>
    </div>
  )
}