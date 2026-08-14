import { ArrowRight, BookOpen, LayoutDashboard, ShieldCheck, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'

const featureCards = [
  {
    title: 'Design system',
    description: 'Consistent spacing, typography, cards, and stateful components for all future modules.',
    icon: LayoutDashboard,
  },
  {
    title: 'Role-ready layout',
    description: 'Shared shell with sidebar, header, and responsive behavior for admin, teacher, student, and parent flows.',
    icon: ShieldCheck,
  },
  {
    title: 'Mobile-first foundation',
    description: 'Touch-friendly actions, drawer navigation, and stacked content for tablets and phones.',
    icon: Smartphone,
  },
  {
    title: 'Future-ready structure',
    description: 'Routing, reusable UI blocks, and placeholders prepared for the next implementation stages.',
    icon: BookOpen,
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,var(--bg)_0%,color-mix(in_srgb,var(--bg)_84%,#ffffff_16%)_100%)]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-lg shadow-emerald-950/10">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text)]">Skeldo SRMS</p>
            <p className="text-xs text-[var(--text-muted)]">Student Result Management</p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <Button as={Link} to="/login" variant="ghost" size="sm">
            Sign in
          </Button>
          <Button as={Link} to="/register" size="sm">
            Create account
          </Button>
        </nav>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-16 sm:px-6 lg:px-8">
        <section className="grid gap-8 rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-2xl shadow-slate-950/10 backdrop-blur-xl lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
          <div>
            <Badge tone="info">Foundation stage complete</Badge>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-[var(--text)] sm:text-5xl">
              A modern, scalable base for the Student Results Management System.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--text-muted)]">
              This stage establishes a polished visual foundation with reusable UI blocks, responsive layouts, and route-ready structure for future dashboards and workflows.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button as={Link} to="/login" className="gap-2">
                Explore the app <ArrowRight className="h-4 w-4" />
              </Button>
              <Button as={Link} to="/register" variant="secondary">
                Preview onboarding
              </Button>
            </div>
          </div>

          <Card className="p-6">
            <CardHeader>
              <div>
                <CardTitle>What is ready</CardTitle>
                <CardDescription>Core building blocks for the next stages of product delivery.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-3 text-sm text-[var(--text)]">
              {['Clean visual language', 'Reusable UI components', 'App shell and responsive navigation', 'Placeholder routes for each role'].map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-4 py-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((feature) => {
            const Icon = feature.icon
            return (
              <Card key={feature.title} className="p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="mt-4">{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </Card>
            )
          })}
        </section>
      </main>
    </div>
  )
}
