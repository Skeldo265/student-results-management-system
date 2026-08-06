import { ArrowRight, Filter, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'

const rows = [
  { name: 'Sample record A', status: 'Active', updated: 'Today', owner: 'Academic Office' },
  { name: 'Sample record B', status: 'Pending', updated: 'Yesterday', owner: 'Class Teacher' },
  { name: 'Sample record C', status: 'Approved', updated: '2 days ago', owner: 'Head Teacher' },
]

export function ModulePage({ route }) {
  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card className="p-6">
          <CardHeader>
            <div>
              <Badge tone="info">Module</Badge>
              <CardTitle className="mt-3 text-3xl">{route.title}</CardTitle>
              <CardDescription className="mt-2 max-w-2xl text-base">{route.subtitle}</CardDescription>
            </div>
            <Button as={Link} to={route.primaryActionPath ?? `/${route.path}/new`} className="shrink-0">
              {route.primaryActionLabel ?? 'Create new'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardHeader>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
              <p className="text-sm text-[var(--text-muted)]">{route.recordLabel}</p>
              <p className="mt-2 text-2xl font-semibold">{route.total}</p>
            </div>
            <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
              <p className="text-sm text-[var(--text-muted)]">Change</p>
              <p className="mt-2 text-2xl font-semibold">{route.change}</p>
            </div>
            <div className="rounded-3xl bg-[var(--surface-muted)] p-4">
              <p className="text-sm text-[var(--text-muted)]">Highlight</p>
              <p className="mt-2 text-sm font-medium leading-6 text-[var(--text)]">{route.highlight}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <CardHeader>
            <div>
              <CardTitle>Quick filters</CardTitle>
              <CardDescription>Use filters before loading the data set</CardDescription>
            </div>
            <Filter className="h-5 w-5 text-[var(--brand-strong)]" />
          </CardHeader>
          <div className="space-y-4">
            <Input placeholder="Search records..." icon={<Search className="h-4 w-4" />} />
            <Input placeholder="Academic year" />
            <Input placeholder="Term / Category" />
          </div>
        </Card>
      </section>

      <Card className="p-6">
        <CardHeader>
          <div>
            <CardTitle>Professional data table</CardTitle>
            <CardDescription>Reusable table patterns for entity management screens</CardDescription>
          </div>
          <Badge tone="neutral">Accessible</Badge>
        </CardHeader>

        <div className="overflow-x-auto rounded-3xl border border-[var(--border)]">
          <table className="min-w-full divide-y divide-[var(--border)] text-left">
            <thead className="bg-[var(--surface-muted)] text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Updated</th>
                <th className="px-5 py-4">Owner</th>
                <th className="px-5 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-[var(--surface-strong)]">
              {rows.map((row) => (
                <tr key={row.name} className="transition hover:bg-black/3 dark:hover:bg-white/3">
                  <td className="px-5 py-4 font-medium text-[var(--text)]">{row.name}</td>
                  <td className="px-5 py-4">
                    <Badge tone={row.status === 'Approved' ? 'success' : row.status === 'Pending' ? 'warning' : 'info'}>{row.status}</Badge>
                  </td>
                  <td className="px-5 py-4 text-[var(--text-muted)]">{row.updated}</td>
                  <td className="px-5 py-4 text-[var(--text-muted)]">{row.owner}</td>
                  <td className="px-5 py-4 text-right">
                    <Button variant="ghost" size="sm">Open</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <EmptyState
        title={`No live ${route.title.toLowerCase()} API data connected yet`}
        description="This module shell is ready for backend integration, permissions, pagination, and server-side search."
        actionLabel="Connect API later"
      />
    </div>
  )
}