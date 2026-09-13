import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  MessageSquare,
  Printer,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'

const features = [
  {
    icon: GraduationCap,
    title: 'Manage students',
    description:
      'Keep student records organized by form, class, stream and academic year.',
  },
  {
    icon: BookOpen,
    title: 'Teacher grade entry',
    description:
      'Teachers can enter marks for the subjects and classes assigned to them.',
  },
  {
    icon: MessageSquare,
    title: 'Send results to parents',
    description:
      'When results are released, parents can receive their child’s results through SMS, WhatsApp or email.',
  },
  {
    icon: Printer,
    title: 'Print results automatically',
    description:
      'Print released student results one by one, with one student result on each paper.',
  },
  {
    icon: Users,
    title: 'Connect students to parents',
    description:
      'Link every student with their parent or guardian contact details for result delivery.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure school management',
    description:
      'Role-based access helps keep administrative, teacher and student information protected.',
  },
]

const workflow = [
  {
    number: '01',
    title: 'Set up your school',
    description:
      'Add the school details, academic year, forms, classes, subjects, teachers and students.',
  },
  {
    number: '02',
    title: 'Teachers enter marks',
    description:
      'Teachers only work with the classes and subjects assigned to them.',
  },
  {
    number: '03',
    title: 'Results are prepared',
    description:
      'The system organizes marks and prepares student results for review and release.',
  },
  {
    number: '04',
    title: 'Parents receive results',
    description:
      'Released results can be sent directly to each parent using their selected communication method.',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-lg">
              <GraduationCap className="h-6 w-6" />
            </div>

            <div>
              <p className="text-sm font-bold tracking-tight">
                Student Results
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Management System
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-2">
            <Button as={Link} to="/login" variant="ghost" size="sm">
              Sign in
            </Button>

            <Button as={Link} to="/register" size="sm">
              Get started
            </Button>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-28 lg:pt-24">
            <div className="flex flex-col justify-center">
              <Badge tone="info">Built for secondary schools</Badge>

              <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Make student results
                <span className="text-[var(--brand)]"> easier to manage.</span>
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--text-muted)]">
                A simple student results management system that helps schools
                manage students, teachers, classes, subjects, marks and results all from one place.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  as={Link}
                  to="/register"
                  size="lg"
                  className="gap-2"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <Button
                  as={Link}
                  to="/login"
                  variant="secondary"
                  size="lg"
                >
                  Sign in
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[var(--text-muted)]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" />
                  Easy school management
                </div>

                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" />
                  Parent result delivery
                </div>

                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" />
                  Automated printing
                </div>
              </div>
            </div>

            {/* Hero dashboard preview */}
            <div className="relative flex items-center justify-center">
              <div className="absolute h-72 w-72 rounded-full bg-[var(--brand-soft)] blur-3xl" />

              <Card className="relative w-full max-w-lg overflow-hidden rounded-[2rem] p-0 shadow-2xl">
                <div className="border-b border-[var(--border)] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">
                        School dashboard
                      </p>
                      <h2 className="mt-1 text-lg font-bold">
                        Results overview
                      </h2>
                    </div>

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-5">
                  <div className="rounded-2xl bg-[var(--surface-strong)] p-4">
                    <p className="text-xs text-[var(--text-muted)]">
                      Students
                    </p>
                    <p className="mt-2 text-2xl font-bold"> </p>
                  </div>

                  <div className="rounded-2xl bg-[var(--surface-strong)] p-4">
                    <p className="text-xs text-[var(--text-muted)]">
                      Teachers
                    </p>
                    <p className="mt-2 text-2xl font-bold"> </p>
                  </div>

                  <div className="rounded-2xl bg-[var(--surface-strong)] p-4">
                    <p className="text-xs text-[var(--text-muted)]">
                      Classes
                    </p>
                    <p className="mt-2 text-2xl font-bold"> </p>
                  </div>

                  <div className="rounded-2xl bg-[var(--surface-strong)] p-4">
                    <p className="text-xs text-[var(--text-muted)]">
                      Subjects
                    </p>
                    <p className="mt-2 text-2xl font-bold"> </p>
                  </div>
                </div>

                <div className="space-y-3 px-5 pb-5">
                  <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                      <Bell className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold">
                        Results ready for release
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Notify parents and print reports
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                      <Smartphone className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold">
                        Parent communication
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        SMS • WhatsApp • Email
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Problem / solution */}
        <section className="border-y border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <Badge tone="info">One connected system</Badge>

              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                From entering marks to delivering results
              </h2>

              <p className="mt-4 text-[var(--text-muted)]">
                Reduce paperwork, avoid scattered records and make the results
                process easier for teachers, administrators and parents.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon

                return (
                  <Card
                    key={feature.title}
                    className="p-6 transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                      <Icon className="h-5 w-5" />
                    </div>

                    <CardTitle className="mt-5">
                      {feature.title}
                    </CardTitle>

                    <CardDescription className="mt-2">
                      {feature.description}
                    </CardDescription>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section>
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <Badge tone="info">How it works</Badge>

              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                A straightforward results workflow
              </h2>

              <p className="mt-4 text-[var(--text-muted)]">
                The system follows the way a secondary school actually
                handles student results.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {workflow.map((item) => (
                <Card key={item.number} className="relative p-6">
                  <span className="text-sm font-bold text-[var(--brand)]">
                    {item.number}
                  </span>

                  <h3 className="mt-4 text-lg font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
                    {item.description}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Parent communication */}
        <section className="border-y border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <Badge tone="info">Results reach parents</Badge>

              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Parents don't need to log into the school system.
              </h2>

              <p className="mt-5 leading-7 text-[var(--text-muted)]">
                Each student can be connected to their parent or guardian.
                When results are released, the system can send that student's
                results directly using the parent's preferred communication
                method.
              </p>

              <div className="mt-8 space-y-3">
                {[
                  'SMS result delivery',
                  'WhatsApp result delivery',
                  'Email result delivery',
                  'Student-to-parent connection',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm font-medium"
                  >
                    <CheckCircle2 className="h-5 w-5 text-[var(--brand)]" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <Card className="p-6">
              <CardHeader>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                  <MessageSquare className="h-5 w-5" />
                </div>

                <CardTitle className="mt-5">
                  Example result notification
                </CardTitle>

                <CardDescription>
                  A simple message containing the student's result information.
                </CardDescription>
              </CardHeader>

              <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] p-5">
                <p className="text-sm font-semibold">
                  Student Results
                </p>

                <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
                  Your child's results for the current term have been
                  released. Please contact the school for any questions
                  regarding the results.
                </p>
              </div>
            </Card>
          </div>
        </section>

        {/* Printing */}
        <section>
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <Card className="overflow-hidden rounded-[2rem] p-8 lg:p-12">
              <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
                <div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                    <Printer className="h-6 w-6" />
                  </div>

                  <h2 className="mt-6 text-3xl font-bold tracking-tight">
                    Print every student's result without doing it manually.
                  </h2>

                  <p className="mt-5 leading-7 text-[var(--text-muted)]">
                    After results are released, the school can start the
                    printing process and produce student results one after
                    another with one student result on each paper.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ['01', 'Select results'],
                    ['02', 'Start printing'],
                    ['03', 'One student per paper'],
                  ].map(([number, title]) => (
                    <div
                      key={number}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] p-5"
                    >
                      <p className="text-sm font-bold text-[var(--brand)]">
                        {number}
                      </p>

                      <p className="mt-3 text-sm font-semibold">
                        {title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-[var(--border)]">
          <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-lg">
              <GraduationCap className="h-6 w-6" />
            </div>

            <h2 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to simplify school results management?
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-[var(--text-muted)]">
              Manage your school's students, teachers, subjects, marks and
              results from one organized system.
            </p>

            <div className="mt-8 flex justify-center gap-3">
              <Button as={Link} to="/register" size="lg" className="gap-2">
                Get started
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button as={Link} to="/login" variant="secondary" size="lg">
                Sign in
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-[var(--text-muted)] sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <p className="font-semibold text-[var(--text)]">
              Student Results Management System
            </p>
            <p className="mt-1">
              Making school results easier to manage and deliver.
            </p>
          </div>

          <p>© {new Date().getFullYear()} All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
