import { Badge } from '../ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../ui/Card'

export function RecentActivity({ title = 'Recent activity', description = 'Latest updates and events', activities = [] }) {
  return (
    <Card className="p-5">
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge tone="info">Live</Badge>
      </CardHeader>

      <ul className="space-y-4">
        {activities.map((activity) => {
          const Icon = activity.icon

          return (
            <li key={activity.description} className="flex gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[var(--text)]">{activity.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span>{activity.time}</span>
                  {activity.badge ? <Badge tone={activity.badgeTone ?? 'neutral'}>{activity.badge}</Badge> : null}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}