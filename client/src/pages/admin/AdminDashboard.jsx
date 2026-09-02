import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  BookOpen,
  GraduationCap,
  School,
  Sparkles,
  Users,
  UserRound,
} from 'lucide-react'

import { useAppStore } from '../../store/useAppStore'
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

const API_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api'

const quickActions = [
  {
    label: 'Add Student',
    to: '/students/new',
    icon: School,
    description: 'Start a new learner registration record.',
  },
  {
    label: 'Add Teacher',
    to: '/teachers/new',
    icon: Users,
    description: 'Create a staff profile and assign duties.',
  },
  {
    label: 'Add Subject',
    to: '/subjects',
    icon: BookOpen,
    description: 'Update the subject catalog and grading setup.',
  },
  {
    label: 'Create Examination',
    to: '/examinations/new',
    icon: Sparkles,
    description: 'Set up a new test or end-term assessment.',
  },
  {
    label: 'View Results',
    to: '/results',
    icon: GraduationCap,
    description: 'Review published classes and result summaries.',
  },
]

function getActivityIcon(type) {
  const value = String(type ?? '').toLowerCase()

  if (
    value.includes('student') ||
    value.includes('registration') ||
    value.includes('admission')
  ) {
    return UserRound
  }

  if (
    value.includes('teacher') ||
    value.includes('staff') ||
    value.includes('user')
  ) {
    return Users
  }

  if (
    value.includes('exam') ||
    value.includes('assessment')
  ) {
    return Sparkles
  }

  if (
    value.includes('result') ||
    value.includes('publish')
  ) {
    return GraduationCap
  }

  return Bell
}

function getActivityBadge(type) {
  const value = String(type ?? '').toLowerCase()

  if (
    value.includes('student') ||
    value.includes('registration') ||
    value.includes('admission')
  ) {
    return {
      badge: 'Registration',
      badgeTone: 'info',
    }
  }

  if (
    value.includes('teacher') ||
    value.includes('staff') ||
    value.includes('user')
  ) {
    return {
      badge: 'Staffing',
      badgeTone: 'success',
    }
  }

  if (
    value.includes('exam') ||
    value.includes('assessment')
  ) {
    return {
      badge: 'Assessment',
      badgeTone: 'warning',
    }
  }

  if (
    value.includes('result') ||
    value.includes('publish')
  ) {
    return {
      badge: 'Published',
      badgeTone: 'success',
    }
  }

  return {
    badge: 'Activity',
    badgeTone: 'info',
  }
}

function formatActivityTime(value) {
  if (!value) {
    return 'Unknown time'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatActivityDescription(activity) {
  if (activity?.details) {
    if (typeof activity.details === 'string') {
      return activity.details
    }

    if (typeof activity.details === 'object') {
      return (
        activity.details.description ??
        activity.details.message ??
        activity.details.action ??
        JSON.stringify(activity.details)
      )
    }
  }

  if (activity?.type) {
    return String(activity.type)
      .replace(/[_-]/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  }

  return 'System activity'
}

export function AdminDashboard() {
  const user = useAppStore((state) => state.user)

  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const token = localStorage.getItem('srms-token')

        if (!token) {
          throw new Error('Authentication token is missing. Please log in again.')
        }

        const response = await fetch(`${API_URL}/admin/dashboard`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        })

        const result = await response.json()

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Unable to load admin dashboard.'
          )
        }

        if (!cancelled) {
          setDashboard(result.data)
        }
      } catch (dashboardError) {
        console.error('Admin dashboard loading error:', dashboardError)

        if (!cancelled) {
          setError(
            dashboardError.message ||
              'Unable to load admin dashboard.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const data = dashboard?.stats

    return [
      {
        label: 'Total Students',
        value: String(data?.totalStudents ?? 0),
        icon: School,
        change: 'Current',
        tone: 'success',
        subtext: 'Active students',
      },
      {
        label: 'Total Teachers',
        value: String(data?.totalTeachers ?? 0),
        icon: Users,
        change: 'Current',
        tone: 'info',
        subtext: 'Active teachers',
      },
      {
        label: 'Total Subjects',
        value: String(data?.totalSubjects ?? 0),
        icon: BookOpen,
        change: 'Current',
        tone: 'neutral',
        subtext: 'Subjects in the school',
      },
      {
        label: 'Total Classes',
        value: String(data?.totalClasses ?? 0),
        icon: GraduationCap,
        change: 'Current',
        tone: 'warning',
        subtext: 'Active class groups',
      },
    ]
  }, [dashboard])

  const studentOverview = useMemo(() => {
    const overview = dashboard?.studentOverview

    return [
      {
        label: 'Total students',
        value: String(overview?.totalStudents ?? 0),
      },
      {
        label: 'Male students',
        value: String(overview?.maleStudents ?? 0),
      },
      {
        label: 'Female students',
        value: String(overview?.femaleStudents ?? 0),
      },
      {
        label: 'Recently registered',
        value: String(overview?.recentlyRegistered ?? 0),
      },
    ]
  }, [dashboard])

  const recentActivities = useMemo(() => {
    const activities = dashboard?.activity ?? []

    return activities.map((activity) => {
      const badge = getActivityBadge(activity.type)

      return {
        icon: getActivityIcon(activity.type),
        description: formatActivityDescription(activity),
        time: formatActivityTime(activity.occurredAt),
        badge: badge.badge,
        badgeTone: badge.badgeTone,
      }
    })
  }, [dashboard])

  const enrollmentByForm = dashboard?.enrollmentByForm ?? []
  const hasAcademicYear = Boolean(
    dashboard?.setupStatus?.hasAcademicYear
  )

  const schoolName =
    dashboard?.school?.name ?? 'School not configured'

  const academicYearLabel =
    dashboard?.academicYear?.label ?? null

  const initials = user?.name
    ? user.name
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'AD'

  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <div className="space-y-3">
            <div className="h-5 w-40 animate-pulse rounded-full bg-[var(--surface-muted)]" />
            <div className="h-9 w-64 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
            <div className="h-5 w-full max-w-2xl animate-pulse rounded-lg bg-[var(--surface-muted)]" />
          </div>
        </Card>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Card key={item} className="p-5">
              <div className="space-y-4">
                <div className="h-5 w-32 animate-pulse rounded-lg bg-[var(--surface-muted)]" />
                <div className="h-9 w-20 animate-pulse rounded-xl bg-[var(--surface-muted)]" />
                <div className="h-4 w-28 animate-pulse rounded-lg bg-[var(--surface-muted)]" />
              </div>
            </Card>
          ))}
        </section>

        <Card className="p-6">
          <p className="text-sm text-[var(--text-muted)]">
            Loading admin dashboard...
          </p>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <Badge tone="warning">Dashboard error</Badge>

          <div className="mt-4">
            <h1 className="text-2xl font-semibold text-[var(--text)]">
              Unable to load admin dashboard
            </h1>

            <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
              {error}
            </p>

            <Button
              className="mt-5"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            <Badge tone="info">Management dashboard</Badge>

            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]">
                Admin Dashboard
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--text-muted)]">
                Welcome back, {user?.name ?? 'Administrator'}. Review
                school operations, registrations, examinations, and
                result publication from one control center.
              </p>
            </div>

            <p className="text-sm text-[var(--text-muted)]">
              Current school:{' '}
              <span className="font-semibold text-[var(--text)]">
                {schoolName}
              </span>
            </p>

            {academicYearLabel && (
              <p className="text-sm text-[var(--text-muted)]">
                Academic year:{' '}
                <span className="font-semibold text-[var(--text)]">
                  {academicYearLabel}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">
                {initials}
              </div>

              <div>
                <p className="text-sm font-semibold text-[var(--text)]">
                  {user?.name ?? 'Administrator'}
                </p>

                <p className="text-xs text-[var(--text-muted)]">
                  {user?.role ?? 'admin'}
                </p>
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

              <CardDescription>
                Current student enrollment snapshot
              </CardDescription>
            </div>
          </CardHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {studentOverview.map((item) => (
              <div
                key={item.label}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4"
              >
                <p className="text-sm text-[var(--text-muted)]">
                  {item.label}
                </p>

                <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {recentActivities.length > 0 ? (
          <RecentActivity
            title="Recent activity"
            description="School office, teaching, and assessment events"
            activities={recentActivities}
          />
        ) : (
          <Card className="p-5">
            <CardHeader>
              <div>
                <CardTitle>Recent activity</CardTitle>

                <CardDescription>
                  School office, teaching, and assessment events
                </CardDescription>
              </div>
            </CardHeader>

            <div className="flex min-h-32 items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface-strong)] p-6 text-center">
              <p className="max-w-sm text-sm leading-6 text-[var(--text-muted)]">
                No recent activity has been recorded yet.
              </p>
            </div>
          </Card>
        )}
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
              <CardTitle>Enrollment overview</CardTitle>

              <CardDescription>
                {hasAcademicYear
                  ? 'Current student enrollment compared with class capacity'
                  : 'Enrollment capacity requires an active academic year'}
              </CardDescription>
            </div>

            {hasAcademicYear && enrollmentByForm.length > 0 && (
              <Badge tone="info">
                {enrollmentByForm.length}{' '}
                {enrollmentByForm.length === 1 ? 'form' : 'forms'}
              </Badge>
            )}
          </CardHeader>

          {!hasAcademicYear ? (
            <div className="flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface-strong)] p-6 text-center">
              <div className="max-w-md">
                <GraduationCap className="mx-auto h-10 w-10 text-[var(--text-muted)]" />

                <h3 className="mt-3 text-sm font-semibold text-[var(--text)]">
                  Academic year not configured
                </h3>

                <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                  Create and mark an academic year as current before
                  enrollment capacity can be displayed here.
                </p>
              </div>
            </div>
          ) : enrollmentByForm.length === 0 ? (
            <div className="flex min-h-48 items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface-strong)] p-6 text-center">
              <div className="max-w-md">
                <School className="mx-auto h-10 w-10 text-[var(--text-muted)]" />

                <h3 className="mt-3 text-sm font-semibold text-[var(--text)]">
                  No class enrollment data
                </h3>

                <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
                  Add active class groups and assign students to see
                  enrollment capacity by form.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {enrollmentByForm.map((item) => {
                const percent =
                  typeof item.capacityPercent === 'number'
                    ? Math.min(Math.max(item.capacityPercent, 0), 100)
                    : null

                return (
                  <div
                    key={item.formName}
                    className="space-y-2"
                  >
                    <div className="flex items-center justify-between gap-4 text-sm">
                      <span className="font-medium text-[var(--text)]">
                        {item.formName}
                      </span>

                      <span className="text-right text-[var(--text-muted)]">
                        {item.enrolled} / {item.capacity || 0} students
                      </span>
                    </div>

                    <div className="h-3 rounded-full bg-[var(--surface-muted)]">
                      {percent !== null && (
                        <div
                          className="h-3 rounded-full bg-gradient-to-r from-[var(--brand)] to-[var(--accent)]"
                          style={{
                            width: `${percent}%`,
                          }}
                        />
                      )}
                    </div>

                    <div className="flex justify-between text-xs text-[var(--text-muted)]">
                      <span>
                        {item.enrolled} enrolled
                      </span>

                      <span>
                        {percent !== null
                          ? `${percent}% capacity`
                          : 'Capacity not configured'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </section>
    </div>
  )
}
