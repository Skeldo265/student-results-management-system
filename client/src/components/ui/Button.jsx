import { LoaderCircle } from 'lucide-react'
import { classNames } from '../../utils/classNames'

const variants = {
  primary:
    'bg-[var(--brand)] text-white shadow-lg shadow-emerald-950/10 hover:bg-[var(--brand-strong)]',
  secondary:
    'bg-[var(--surface-muted)] text-[var(--text)] hover:bg-[color-mix(in_srgb,var(--surface-muted)_76%,white_24%)]',
  outline:
    'border border-[var(--border)] bg-transparent text-[var(--text)] hover:bg-[var(--surface-muted)]',
  ghost: 'bg-transparent text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/8',
  danger: 'bg-[var(--danger)] text-white hover:opacity-90',
}

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
}

export function Button({ as: Component = 'button', className, variant = 'primary', size = 'md', loading = false, disabled = false, children, ...props }) {
  const isDisabled = disabled || loading

  if (Component === 'button') {
    return (
      <button
        className={classNames(
          'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className,
        )}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
        {children}
      </button>
    )
  }

  return (
    <Component
      className={classNames(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent',
        variants[variant],
        sizes[size],
        className,
      )}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
      {children}
    </Component>
  )
}