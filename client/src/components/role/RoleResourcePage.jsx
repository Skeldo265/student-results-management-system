import { useEffect, useState } from 'react'
import { http } from '../../api/http'
import { Badge } from '../ui/Badge'
import { Card, CardDescription, CardHeader, CardTitle } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'

export function RoleResourcePage({ role, resource, title, description }) {
  const [state, setState] = useState({ loading: true, error: '', data: null })

  async function loadResource() {
    setState({ loading: true, error: '', data: null })
    try {
      const response = await http.get(`/${role}/${resource}`)
      setState({ loading: false, error: '', data: response.data?.data ?? response.data })
    } catch (error) {
      setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load this workspace.', data: null })
    }
  }

  useEffect(() => {
    let active = true

    async function loadInitialResource() {
      try {
        const response = await http.get(`/${role}/${resource}`)
        if (active) setState({ loading: false, error: '', data: response.data?.data ?? response.data })
      } catch (error) {
        if (active) setState({ loading: false, error: error.response?.data?.message ?? 'Unable to load this workspace.', data: null })
      }
    }

    loadInitialResource()
    return () => { active = false }
  }, [role, resource])

  return (
    <div className="space-y-6">
      <Card className="p-6 sm:p-8">
        <CardHeader>
          <div>
            <Badge tone="info">{role} workspace</Badge>
            <CardTitle className="mt-3 text-3xl">{title}</CardTitle>
            <CardDescription className="mt-2 max-w-2xl text-base">{description}</CardDescription>
          </div>
        </CardHeader>
      </Card>

      {state.loading ? <EmptyState title={`Loading ${title.toLowerCase()}`} description="Retrieving the latest information from the server." /> : null}
      {state.error ? <EmptyState title="Unable to load workspace" description={state.error} actionLabel="Try again" onAction={loadResource} /> : null}
      {!state.loading && !state.error ? (
        <Card className="p-6">
          <CardHeader>
            <div>
              <CardTitle>{title} data</CardTitle>
              <CardDescription>This role-owned workspace is ready for its workflow data and actions.</CardDescription>
            </div>
            <Badge tone="success">Connected</Badge>
          </CardHeader>
          <pre className="overflow-x-auto rounded-2xl bg-[var(--surface-muted)] p-4 text-xs text-[var(--text-muted)]">
            {JSON.stringify(state.data, null, 2)}
          </pre>
        </Card>
      ) : null}
    </div>
  )
}