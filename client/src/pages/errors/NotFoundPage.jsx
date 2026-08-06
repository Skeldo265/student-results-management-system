import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-lg p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-muted)]">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)]">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">The page you are looking for does not exist or has been moved.</p>
        <Button as={Link} to="/dashboard" className="mt-6">
          Return to dashboard
        </Button>
      </Card>
    </main>
  )
}