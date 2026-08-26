import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  School,
  Sparkles,
  Users,
  Bell,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { useAppStore } from '../../store/useAppStore'
import { http } from '../../api/http'

import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { QuickActions } from '../../components/dashboard/QuickActions'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { StatCard } from '../../components/dashboard/StatCard'

const quickActions = [
  {
    label: 'Enter Marks',
    to: '/teacher/marks',
    icon: ClipboardCheck,
    description: 'Open the marks entry workflow for assigned classes.',
  },
  {
    label: 'View Students',
    to: '/teacher/students',
    icon: Users,
    description: 'Inspect the learner list and class allocations.',
  },
  {
    label: 'Create Examination',
    to: '/teacher/examinations',
    icon: Sparkles,
    description: 'Set up a subject test or assessment schedule.',
  },
  {
    label: 'View Results',
    to: '/teacher/results',
    icon: School,
    description: 'Review published and pending result sheets.',
  },
]

export function TeacherDashboard() {
  const user = useAppStore((state) => state.user)

  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await http.get('/teacher/dashboard')

      /*
       * Backend response:
       *
       * {
       *   success: true,
       *   data: {
       *     teacher: {},
       *     school: {},
       *     stats: {},
       *     classes: [],
       *     recentExams: [],
       *     activity: []
       *   }
       * }
       *
       * Use response.data.data when available.
       */
      const dashboardData = response.data?.data || response.data

      setDashboard(dashboardData)
    } catch (err) {
      console.error('Failed to load teacher dashboard:', err)

      const message =
        err.response?.data?.message ||
        err.message ||
        'Unable to load the teacher dashboard.'

      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <div className="space-y-3">
            <Badge tone="info">Teaching dashboard</Badge>

            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">
              Teacher Dashboard
            </h1>

            <p className="text-sm text-[var(--text-muted)]">
              Loading your dashboard...
            </p>
          </div>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <div className="space-y-3">
            <Badge tone="warning">Dashboard error</Badge>

            <h1 className="text-2xl font-semibold text-[var(--text)]">
              Unable to load teacher dashboard
            </h1>

            <p className="text-sm leading-6 text-[var(--text-muted)]">
              {error}
            </p>

            <Button
              variant="primary"
              onClick={loadDashboard}
            >
              Try again
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <Badge tone="warning">Dashboard error</Badge>

          <h1 className="mt-3 text-2xl font-semibold text-[var(--text)]">
            No dashboard data
          </h1>

          <p className="mt-2 text-sm text-[var(--text-muted)]">
            The server did not return teacher dashboard data.
          </p>

          <Button
            className="mt-4"
            variant="primary"
            onClick={loadDashboard}
          >
            Try again
          </Button>
        </Card>
      </div>
    )
  }

  const teacher = dashboard.teacher || {}
  const school = dashboard.school || {}
  const dashboardStats = dashboard.stats || {}

  const classes = Array.isArray(dashboard.classes)
    ? dashboard.classes
    : []

  const pendingTasks = Array.isArray(dashboard.pendingTasks)
    ? dashboard.pendingTasks
    : []

  const recentExams = Array.isArray(dashboard.recentExams)
    ? dashboard.recentExams
    : []

  /*
   * Backend currently returns "activity".
   * The frontend component expects "activities".
   */
  const activityItems = Array.isArray(dashboard.activities)
    ? dashboard.activities
    : Array.isArray(dashboard.activity)
      ? dashboard.activity
      : []

  const stats = [
    {
      label: 'My Classes',
      value: Number(dashboardStats.myClasses ?? 0),
      icon: GraduationCap,
      change: 'Current assignments',
      tone: 'info',
      subtext: 'Assigned class groups',
    },
    {
      label: 'My Subjects',
      value: Number(dashboardStats.mySubjects ?? 0),
      icon: BookOpen,
      change: 'Current subjects',
      tone: 'success',
      subtext: 'Subjects assigned to you',
    },
    {
      label: 'Pending Marks',
      value: Number(dashboardStats.pendingMarks ?? 0),
      icon: ClipboardCheck,
      change: 'Needs attention',
      tone: 'warning',
      subtext: 'Marks awaiting submission',
    },
    {
      label: 'Published Results',
      value: Number(dashboardStats.publishedResults ?? 0),
      icon: Sparkles,
      change: 'Published',
      tone: 'success',
      subtext: 'Results released',
    },
  ]

  const teacherName =
    teacher.name ||
    user?.name ||
    'Teacher'

  const teacherRole =
    teacher.role ||
    user?.role ||
    'Teacher'

  /*
   * The school name comes from the database.
   *
   * We intentionally do NOT hard-code a school name here.
   */
  const schoolName =
    school.name ||
    'School'

  const initials = teacherName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="space-y-6">

      {/* Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">

          <div className="space-y-3">

            <Badge tone="info">
              Teaching dashboard
            </Badge>

            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">
                Teacher Dashboard
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
                Welcome back, {teacherName}. Keep classes,
                examinations, and mark entry moving smoothly
                across the school day.
              </p>
            </div>

            <p className="text-sm text-[var(--text-muted)]">
              School:{' '}
              <span className="font-semibold text-[var(--text)]">
                {schoolName}
              </span>
            </p>

          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">
              {initials || 'TR'}
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--text)]">
                {teacherName}
              </p>

              <p className="text-xs text-[var(--text-muted)]">
                {teacherRole}
              </p>
            </div>

          </div>

        </div>
      </Card>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            {...stat}
          />
        ))}
      </section>

      {/* Classes + Pending Tasks */}
      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">

        <Card className="p-5">

          <CardHeader>
            <div>
              <CardTitle>
                My classes
              </CardTitle>

              <CardDescription>
                Current teaching assignments and class details
              </CardDescription>
            </div>
          </CardHeader>

          {classes.length === 0 ? (

            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)] p-6 text-center">

              <p className="font-medium text-[var(--text)]">
                No classes assigned
              </p>

              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Classes assigned to you will appear here.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto rounded-3xl border border-[var(--border)]">

              <table className="min-w-full divide-y divide-[var(--border)] text-left">

                <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">

                  <tr>
                    <th className="px-5 py-4">
                      Class
                    </th>

                    <th className="px-5 py-4">
                      Students
                    </th>

                    <th className="px-5 py-4">
                      Subject
                    </th>

                    <th className="px-5 py-4">
                      Academic year
                    </th>

                    <th className="px-5 py-4"></th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-strong)]">

                  {classes.map((item, index) => (

                    <tr
                      key={item.id || item.className || index}
                      className="transition hover:bg-black/3 dark:hover:bg-white/3"
                    >

                      <td className="px-5 py-4 font-medium text-[var(--text)]">
                        {item.className ||
                          item.class_name ||
                          '-'}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)]">
                        {item.students ?? 0}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)]">
                        {item.subject?.name ||
                          item.subject ||
                          '-'}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)]">
                        {item.academicYear ||
                          item.year ||
                          item.academic_year ||
                          '-'}
                      </td>

                      <td className="px-5 py-4 text-right">

                        <Button
                          variant="ghost"
                          size="sm"
                          as="a"
                          href="/teacher/classes"
                        >
                          Open class
                        </Button>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </Card>

        <div className="space-y-6">

          <Card className="p-5">

            <CardHeader>
              <div>
                <CardTitle>
                  Pending tasks
                </CardTitle>

                <CardDescription>
                  Teaching work that still needs attention
                </CardDescription>
              </div>
            </CardHeader>

            {pendingTasks.length === 0 ? (

              <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)] p-6 text-center">

                <p className="font-medium text-[var(--text)]">
                  No pending tasks
                </p>

                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Your pending teaching tasks will appear here.
                </p>

              </div>

            ) : (

              <div className="space-y-4">

                {pendingTasks.map((task, index) => (

                  <div
                    key={task.id || task.title || index}
                    className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4"
                  >

                    <div className="flex flex-wrap items-center justify-between gap-2">

                      <p className="font-semibold text-[var(--text)]">
                        {task.title}
                      </p>

                      <Badge tone={task.tone || 'neutral'}>
                        {task.status}
                      </Badge>

                    </div>

                    <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                      {task.detail}
                    </p>

                  </div>

                ))}

              </div>

            )}

          </Card>

          <QuickActions
            title="Quick actions"
            description="Fast access to teaching tools"
            actions={quickActions}
          />

        </div>

      </section>

      {/* Recent Examinations + Activity */}
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">

        <Card className="p-5">

          <CardHeader>
            <div>
              <CardTitle>
                Recent examinations
              </CardTitle>

              <CardDescription>
                Latest exams, classes, and publication progress
              </CardDescription>
            </div>
          </CardHeader>

          {recentExams.length === 0 ? (

            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)] p-6 text-center">

              <p className="font-medium text-[var(--text)]">
                No examinations found
              </p>

              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Your recent examinations will appear here.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto rounded-3xl border border-[var(--border)]">

              <table className="min-w-full divide-y divide-[var(--border)] text-left">

                <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">

                  <tr>

                    <th className="px-5 py-4">
                      Examination
                    </th>

                    <th className="px-5 py-4">
                      Subject
                    </th>

                    <th className="px-5 py-4">
                      Class
                    </th>

                    <th className="px-5 py-4">
                      Date
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-strong)]">

                  {recentExams.map((exam, index) => (

                    <tr
                      key={exam.id || exam.name || index}
                      className="transition hover:bg-black/3 dark:hover:bg-white/3"
                    >

                      <td className="px-5 py-4 font-medium text-[var(--text)]">
                        {exam.name ||
                          exam.exam_name ||
                          '-'}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)]">
                        {exam.subject ||
                          exam.subject_name ||
                          '-'}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)]">
                        {exam.className ||
                          exam.class_name ||
                          '-'}
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)]">
                        {exam.date ||
                          exam.exam_date ||
                          '-'}
                      </td>

                      <td className="px-5 py-4">

                        <Badge
                          tone={
                            exam.status === 'Published'
                              ? 'success'
                              : exam.status === 'Marking'
                                ? 'warning'
                                : 'info'
                          }
                        >
                          {exam.status || 'Unknown'}
                        </Badge>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </Card>

        {activityItems.length > 0 ? (

          <RecentActivity
            title="Teaching updates"
            description="Most recent actions from class and exam workflows"
            activities={activityItems}
          />

        ) : (

          <Card className="p-5">

            <CardHeader>
              <div>
                <CardTitle>
                  Teaching updates
                </CardTitle>

                <CardDescription>
                  Most recent actions from class and exam workflows
                </CardDescription>
              </div>
            </CardHeader>

            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)] p-6 text-center">

              <Bell className="mx-auto h-8 w-8 text-[var(--text-muted)]" />

              <p className="mt-3 font-medium text-[var(--text)]">
                No recent activity
              </p>

              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Your recent teaching activity will appear here.
              </p>

            </div>

          </Card>

        )}

      </section>

    </div>
  )
}