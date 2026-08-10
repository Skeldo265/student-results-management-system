import { classNames } from '../../utils/classNames'

export function Select({ className, label, hint, error, id, options = [], placeholder, children, ...props }) {
  const selectId = id ?? props.name

  return (
    <label className="block space-y-2">
      {label ? <span className="text-sm font-medium text-[var(--text)]">{label}</span> : null}
      <select
        id={selectId}
        className={classNames(
          'w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--brand-soft)]',
          error ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-red-500/10' : '',
          className,
        )}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {children ?? options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? <span className="text-xs font-medium text-[var(--danger)]">{error}</span> : null}
      {!error && hint ? <span className="text-xs text-[var(--text-muted)]">{hint}</span> : null}
    </label>
  )
}
