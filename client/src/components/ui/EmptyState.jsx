import { Button } from './Button'

export function EmptyState({ title, description, actionLabel, onAction, icon: Icon }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface-strong)] p-8 text-center">
      {Icon ? <Icon className="mb-4 h-10 w-10 text-[var(--brand)]" /> : null}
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