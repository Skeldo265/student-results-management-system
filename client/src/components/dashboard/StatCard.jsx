import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'

export function StatCard({ label, value, icon: Icon, change, tone = 'neutral', subtext }) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--brand)] via-[var(--accent)] to-sky-500" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--text-muted)]">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--text)]">{value}</p>
        </div>
        <div className="rounded-2xl bg-[var(--brand-soft)] p-3 text-[var(--brand-strong)]">
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="space-y-1 text-xs text-[var(--text-muted)]">
          {subtext ? <p>{subtext}</p> : null}
        </div>
        {change ? <Badge tone={tone}>{change}</Badge> : null}
      </div>
    </Card>
  )
}