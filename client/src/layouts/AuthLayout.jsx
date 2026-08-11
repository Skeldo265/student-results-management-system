import { GraduationCap, Sparkles } from 'lucide-react'
import { Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] shadow-2xl shadow-slate-950/10 backdrop-blur-xl lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(145deg,rgba(15,118,110,0.98),rgba(8,47,73,0.98))] p-8 text-white sm:p-10">
          <div className="absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.18),transparent_0),radial-gradient(circle_at_80%_0%,rgba(251,191,36,0.18),transparent_0),radial-gradient(circle_at_80%_80%,rgba(34,197,94,0.14),transparent_0)]" />
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 backdrop-blur">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-white/70">SRMS</p>
              <h1 className="text-xl font-semibold">Student Results Management System</h1>
            </div>
          </div>

          <div className="relative z-10 max-w-xl py-16">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white/85 backdrop-blur">
              <Sparkles className="h-4 w-4" />
              School operations for students, teachers, examinations, marks, and results
            </span>
            <h2 className="max-w-lg text-4xl font-semibold tracking-tight sm:text-5xl">
              Manage learners, results, and communication from one secure platform.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-7 text-white/78 sm:text-lg">
              Built for administrators, teachers, and school staff with role-aware workflows, clear reporting, and a polished mobile-first experience.
            </p>
          </div>

          <div className="relative z-10 grid gap-4 text-sm text-white/78 sm:grid-cols-3">
            <div className="rounded-3xl border border-white/12 bg-white/8 p-4">
              <p className="text-2xl font-semibold text-white">2.8k</p>
              <p>Student records</p>
            </div>
            <div className="rounded-3xl border border-white/12 bg-white/8 p-4">
              <p className="text-2xl font-semibold text-white">96%</p>
              <p>Result completion</p>
            </div>
            <div className="rounded-3xl border border-white/12 bg-white/8 p-4">
              <p className="text-2xl font-semibold text-white">24/7</p>
              <p>Secure access</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-lg">
            <Outlet />
          </div>
        </section>
      </div>
    </main>
  )
}