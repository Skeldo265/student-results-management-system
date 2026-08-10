import { ArrowRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'

export function PlaceholderPage({ title = 'Coming soon', description = 'This workspace is ready for the next stage of feature implementation.', role = 'Role' }) {
  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <CardHeader>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-muted)]">{role} view</p>
            <CardTitle className="mt-2 text-2xl">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </CardHeader>

        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
            <Sparkles className="h-6 w-6" />
          </div>
          <p className="mt-4 text-sm leading-7 text-[var(--text-muted)]">
            This placeholder route is part of the frontend foundation. It will soon host role-specific dashboards, records, workflows, and data views.
          </p>
          <Button as={Link} to="/dashboard" className="mt-6 gap-2">
            Return to dashboard <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  )
}
