import { ArrowUpRight, Bell, CheckCircle2, Clock3, GraduationCap, School, Users, BookOpen, Activity, BadgeCheck, TrendingUp, CalendarDays, FileText } from 'lucide-react'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Breadcrumbs } from '../../components/ui/Breadcrumbs'
import { Skeleton } from '../../components/ui/Skeleton'

const summaryCards = [
  { label: 'Total Students', value: '2,840', icon: School, change: '+8.4%', tone: 'success' },
  { label: 'Total Teachers', value: '144', icon: Users, change: '+3.1%', tone: 'info' },
  { label: 'Classes', value: '48', icon: GraduationCap, change: 'Stable', tone: 'neutral' },
  { label: 'Subjects', value: '36', icon: BookOpen, change: '+6', tone: 'warning' },
  { label: 'Pending Results', value: '12', icon: Clock3, change: '4 urgent', tone: 'danger' },
  { label: 'Attendance Today', value: '94%', icon: CheckCircle2, change: 'Future-ready', tone: 'success' },
]

const activities = [
  'Form 3 Science results approved by Academic Office',
  'New transfer student added to Form 2 Blue stream',
  'Marks entry opened for Mathematics and Biology',
  'Notification templates queued for parent SMS delivery',
]

const notifications = [
  { title: 'Result publication locked', detail: 'Term 2 results now await final sign-off.' },
  { title: 'Parent notification batch', detail: 'Email, SMS, and WhatsApp templates are ready.' },
  { title: 'Teacher assignment', detail: 'Two classes are still missing subject assignments.' },
]

function StatCard({ label, value, change, icon: Icon, tone }) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--brand)] via-[var(--accent)] to-sky-500" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--text-muted)]">{label}</p>
          <h3 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text)]">{value}</h3>
        </div>
        <div className="rounded-2xl bg-[var(--brand-soft)] p-3 text-[var(--brand-strong)]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <Badge tone={tone}>{change}</Badge>
        <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
      </div>
    </Card>
  )
}

function MetricPanel({ title, subtitle, icon: Icon, children }) {
  return (
    <Card className="p-5">
      <CardHeader className="mb-3 items-center">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </div>
        <div className="rounded-2xl bg-[var(--brand-soft)] p-3 text-[var(--brand-strong)]">
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      {children}
    </Card>
  )
}

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Dashboard' }]} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {summaryCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <MetricPanel title="Results performance" subtitle="Pass rate trend across the current term" icon={TrendingUp}>
          <div className="space-y-4">
            {[
              { label: 'Form 1', value: 82 },
              { label: 'Form 2', value: 87 },
              { label: 'Form 3', value: 91 },
              { label: 'Form 4', value: 88 },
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
        </MetricPanel>

        <div className="space-y-6">
          <MetricPanel title="Latest notifications" subtitle="Important updates across school operations" icon={Bell}>
            <div className="space-y-4">
              {notifications.map((item) => (
                <div key={item.title} className="rounded-2xl border border-[var(--border)] p-4">
                  <p className="font-semibold text-[var(--text)]">{item.title}</p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">{item.detail}</p>
                </div>
              ))}
            </div>
          </MetricPanel>

          <MetricPanel title="Subject performance" subtitle="Highest average subjects this term" icon={Activity}>
            <div className="space-y-3 text-sm">
              {['Mathematics 94%', 'English 91%', 'Biology 89%', 'Chemistry 87%'].map((subject) => (
                <div key={subject} className="flex items-center justify-between rounded-2xl bg-[var(--surface-muted)] px-4 py-3 text-[var(--text)]">
                  <span>{subject}</span>
                  <Badge tone="success">Excellent</Badge>
                </div>
              ))}
            </div>
          </MetricPanel>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Recent activities</CardTitle>
              <CardDescription>Audited actions and workflow updates</CardDescription>
            </div>
            <Badge tone="info">Live</Badge>
          </CardHeader>
          <ul className="space-y-4">
            {activities.map((item) => (
              <li key={item} className="flex gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                  <FileText className="h-4 w-4" />
                </div>
                <p className="text-sm leading-6 text-[var(--text)]">{item}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Operational snapshot</CardTitle>
              <CardDescription>What the school office needs to watch today</CardDescription>
            </div>
            <CalendarDays className="h-5 w-5 text-[var(--brand-strong)]" />
          </CardHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Attendance', value: '94%', icon: BadgeCheck },
              { label: 'Pending approvals', value: '12', icon: Clock3 },
              { label: 'Notifications queued', value: '1,244', icon: Bell },
              { label: 'Result batches', value: '4', icon: CheckCircle2 },
            ].map((item) => (
              <div key={item.label} className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
                <item.icon className="h-5 w-5 text-[var(--brand-strong)]" />
                <p className="mt-4 text-sm text-[var(--text-muted)]">{item.label}</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Pass rate outlook</CardTitle>
              <CardDescription>Comparison against the previous term</CardDescription>
            </div>
            <Badge tone="success">+6.2%</Badge>
          </CardHeader>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {['76%', '81%', '85%', '90%'].map((value, index) => (
              <div key={value} className="rounded-3xl bg-[var(--surface-muted)] p-4">
                <p className="text-sm text-[var(--text-muted)]">Week {index + 1}</p>
                <p className="mt-2 text-3xl font-semibold text-[var(--text)]">{value}</p>
                <Skeleton className="mt-4 h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <CardHeader>
            <div>
              <CardTitle>Parent delivery</CardTitle>
              <CardDescription>Prepared notifications with actual results content</CardDescription>
            </div>
          </CardHeader>
          <div className="space-y-4 text-sm">
            <div className="rounded-3xl border border-[var(--border)] p-4">
              <p className="font-semibold text-[var(--text)]">SMS</p>
              <p className="mt-1 text-[var(--text-muted)]">Result summary, grades, and class position included.</p>
            </div>
            <div className="rounded-3xl border border-[var(--border)] p-4">
              <p className="font-semibold text-[var(--text)]">Email</p>
              <p className="mt-1 text-[var(--text-muted)]">Full report card PDF attached securely.</p>
            </div>
            <div className="rounded-3xl border border-[var(--border)] p-4">
              <p className="font-semibold text-[var(--text)]">WhatsApp</p>
              <p className="mt-1 text-[var(--text-muted)]">Quick result alerts with a link to the report card.</p>
            </div>
          </div>
        </Card>
      </section>
    </div>
  )
}