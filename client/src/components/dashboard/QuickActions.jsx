import { Link } from 'react-router-dom'
import { Card, CardDescription, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'

export function QuickActions({ title = 'Quick actions', description = 'Shortcuts to common tasks', actions = [] }) {
  return (
    <Card className="p-5">
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {actions.map((action) => {
          const Icon = action.icon

          return (
            <div key={action.label} className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
              <Button as={Link} to={action.to} variant={action.variant ?? 'secondary'} className="w-full justify-start text-left">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{action.label}</span>
              </Button>
              {action.description ? <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">{action.description}</p> : null}
            </div>
          )
        })}
      </div>
    </Card>
  )
}