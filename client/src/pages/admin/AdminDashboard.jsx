import { Bell, BookOpen, GraduationCap, School, Sparkles, Users, UserRound } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { QuickActions } from '../../components/dashboard/QuickActions'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { StatCard } from '../../components/dashboard/StatCard'

const schoolName = 'Bluecrest Secondary School'

const stats = [
  { label: 'Total Students', value: '2,840', icon: School, change: '+8.4%', tone: 'success', subtext: 'Up from last term' },
  { label: 'Total Teachers', value: '144', icon: Users, change: '+3.1%', tone: 'info', subtext: 'New hires included' },
  { label: 'Total Subjects', value: '36', icon: BookOpen, change: 'Stable', tone: 'neutral', subtext: 'Curriculum aligned' },
  { label: 'Total Classes', value: '48', icon: GraduationCap, change: '+2', tone: 'warning', subtext: 'Includes streams and form groups' },
]

const studentOverview = [
  { label: 'Total students', value: '2,840' },
  { label: 'Male students', value: '1,356' },
  { label: 'Female students', value: '1,484' },
  { label: 'Recently registered', value: '38' },
]

const recentActivities = [
  { icon: UserRound, description: 'New student registered for Form 2 Science', time: 'Today, 08:45', badge: 'Registration', badgeTone: 'info' },
  { icon: Users, description: 'Teacher added to Mathematics and ICT departments', time: 'Today, 09:30', badge: 'Staffing', badgeTone: 'success' },
  { icon: Sparkles, description: 'Mid-term examination created for Term 2', time: 'Yesterday, 14:10', badge: 'Assessment', badgeTone: 'warning' },
  { icon: Bell, description: 'Results published for Form 4 candidates', time: 'Yesterday, 16:25', badge: 'Published', badgeTone: 'success' },
]

const quickActions = [
  { label: 'Add Student', to: '/students/new', icon: School, description: 'Start a new learner registration record.' },
  { label: 'Add Teacher', to: '/teachers/new', icon: Users, description: 'Create a staff profile and assign duties.' },
  { label: 'Add Subject', to: '/subjects', icon: BookOpen, description: 'Update the subject catalog and grading setup.' },
  { label: 'Create Examination', to: '/examinations/new', icon: Sparkles, description: 'Set up a new test or end-term assessment.' },
  { label: 'View Results', to: '/results', icon: GraduationCap, description: 'Review published classes and result summaries.' },
]

export function AdminDashboard() {
  const user = useAppStore((state) => state.user)

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            <Badge tone="info">Management dashboard</Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">Admin Dashboard</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
                Welcome back, {user?.name ?? 'Administrator'}. Review school operations, registrations, examinations, and result publication from one control center.
              </p>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              Current school: <span className="font-semibold text-[var(--text)]">{schoolName}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="ghost" size="sm" aria-label="Notifications">
              <Bell className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">
                {user?.name
                  ? user.name
                      .split(' ')
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join('')
                  : 'AD'}
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">{user?.name ?? 'Administrator'}</p>
                <p className="text-xs text-[var(--text-muted)]">{user?.role ?? 'admin'}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Student overview</CardTitle>
              <CardDescription>Enrollment snapshot for the current school year</CardDescription>
            </div>
          </CardHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {studentOverview.map((item) => (
              <div key={item.label} className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
                <p className="text-sm text-[var(--text-muted)]">{item.label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text)]">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>

        <RecentActivity
          title="Recent activity"
          description="School office, teaching, and assessment events"
          activities={recentActivities}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <QuickActions
          title="Quick actions"
          description="Common admin tasks and management shortcuts"
          actions={quickActions}
        />

        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Enrollment trend</CardTitle>
              <CardDescription>Simple visual summary of student growth and registration flow</CardDescription>
            </div>
            <Badge tone="success">+8.4%</Badge>
          </CardHeader>

          <div className="space-y-4">
            {[
              { label: 'Form 1', value: 84 },
              { label: 'Form 2', value: 90 },
              { label: 'Form 3', value: 87 },
              { label: 'Form 4', value: 79 },
            ].map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--text)]">{item.label}</span>
                  <span className="text-[var(--text-muted)]">{item.value}% capacity</span>
                </div>
                <div className="h-3 rounded-full bg-[var(--surface-muted)]">
                  <div className="h-3 rounded-full bg-gradient-to-r from-[var(--brand)] to-[var(--accent)]" style={{ width: `${item.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  )
}