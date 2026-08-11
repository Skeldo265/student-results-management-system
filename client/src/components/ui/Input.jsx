import { classNames } from '../../utils/classNames'

export function Input({ className, label, hint, error, id, icon, suffix, required = false, ...props }) {
  const inputId = id ?? props.name

  return (
    <label className="block space-y-2">
      {label ? (
        <span className="text-sm font-medium text-[var(--text)]">
          {label}
          {required ? <span className="ml-1 text-[var(--danger)]">*</span> : null}
        </span>
      ) : null}
      <div className="relative">
        {icon ? <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[var(--text-muted)]">{icon}</span> : null}
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          className={classNames(
            'w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--brand-soft)]',
            icon ? 'pl-11' : '',
            suffix ? 'pr-12' : '',
            error ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-red-500/10' : '',
            className,
          )}
          {...props}
        />
        {suffix ? <div className="absolute inset-y-0 right-3 flex items-center">{suffix}</div> : null}
      </div>
      {error ? <span className="text-xs font-medium text-[var(--danger)]">{error}</span> : null}
      {!error && hint ? <span className="text-xs text-[var(--text-muted)]">{hint}</span> : null}
    </label>
  )
}