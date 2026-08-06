import { classNames } from '../../utils/classNames'

export function Card({ className, children, ...props }) {
  return (
    <section className={classNames('soft-panel rounded-3xl p-5 shadow-sm', className)} {...props}>
      {children}
    </section>
  )
}

export function CardHeader({ className, children, ...props }) {
  return (
    <div className={classNames('mb-4 flex items-start justify-between gap-4', className)} {...props}>
      {children}
    </div>
  )
}

export function CardTitle({ className, children, ...props }) {
  return (
    <h3 className={classNames('text-lg font-semibold tracking-tight text-[var(--text)]', className)} {...props}>
      {children}
    </h3>
  )
}

export function CardDescription({ className, children, ...props }) {
  return (
    <p className={classNames('mt-1 text-sm text-[var(--text-muted)]', className)} {...props}>
      {children}
    </p>
  )
}