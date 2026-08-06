import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'

export function AuthFormShell({ title, subtitle, children, primaryAction, helperLink, helperText }) {
  return (
    <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-muted)]">Secure access</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text)]">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{subtitle}</p>
      </div>

      <div className="space-y-4">{children}</div>

      {primaryAction ? <div className="mt-6">{primaryAction}</div> : null}

      {helperLink ? (
        <p className="mt-6 text-sm text-[var(--text-muted)]">
          {helperText}{' '}
          <Link to={helperLink.to} className="font-semibold text-[var(--brand-strong)] hover:underline">
            {helperLink.label}
          </Link>
        </p>
      ) : null}
    </Card>
  )
}