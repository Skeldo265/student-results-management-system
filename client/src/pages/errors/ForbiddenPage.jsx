import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'

export function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-lg p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-muted)]">403</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)]">Access denied</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">Your role does not have permission to view this section.</p>
        <Button as={Link} to="/dashboard" className="mt-6">
          Back to dashboard
        </Button>
      </Card>
    </main>
  )
}