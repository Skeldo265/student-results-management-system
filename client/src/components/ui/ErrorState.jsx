import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'

export function ErrorState({ title = 'Something went wrong', description = 'Please try again in a moment.', actionLabel, onAction, icon: Icon = AlertTriangle }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-8 text-center">
      <div className="mb-4 rounded-2xl bg-[var(--danger)]/12 p-3 text-[var(--danger)]">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]">{description}</p>
      {actionLabel ? (
        <Button className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}
