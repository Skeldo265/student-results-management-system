import { useEffect } from 'react'
import { Bell, ChevronDown, LogOut, Menu, MoonStar, PanelLeftClose, PanelLeftOpen, Search, Shield, SunMedium } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { http } from '../api/http'
import { Button } from '../components/ui/Button'
import { ToastCenter } from '../components/ui/ToastCenter'
import { useAppStore } from '../store/useAppStore'
import { classNames } from '../utils/classNames'
import { getSidebarNavigation } from '../constants/navigation'

function SidebarLink({ item, collapsed, onNavigate }) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        classNames(
          'group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition',
          isActive
            ? 'bg-[var(--brand-soft)] text-[var(--brand-strong)] shadow-sm'
            : 'text-[var(--text-muted)] hover:bg-black/5 hover:text-[var(--text)] dark:hover:bg-white/8',
          collapsed ? 'justify-center' : '',
        )
      }
      title={collapsed ? item.label : undefined}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed ? <span>{item.label}</span> : null}
    </NavLink>
  )
}

function ModuleHeader({ schoolName }) {
  const location = useLocation()
  const parts = location.pathname.split('/').filter(Boolean)

  let label = 'Dashboard'

  if (parts.length >= 2 && parts[1] === 'dashboard') {
    label = `${parts[0].charAt(0).toUpperCase()}${parts[0].slice(1)} Dashboard`
  } else if (parts[0] === 'students') {
    label = 'Students'
  } else if (parts[0] === 'teachers') {
    label = 'Teachers'
  } else if (parts[0] === 'classes') {
    label = 'Classes'
  } else if (parts[0] === 'subjects') {
    label = 'Subjects'
  } else if (parts[0] === 'examinations') {
    label = 'Examinations'
  } else if (parts[0] === 'marks-entry' || parts[1] === 'marks') {
    label = 'Marks Entry'
  } else if (parts[0] === 'results') {
    label = 'Results'
  } else if (parts[0] === 'notifications') {
    label = 'Notifications'
  } else if (parts[0] === 'users') {
    label = 'Users'
  } else if (parts[0] === 'settings') {
    label = 'Settings'
  } else if (parts[1]) {
    label = `${parts[1].charAt(0).toUpperCase()}${parts[1].slice(1).replaceAll('-', ' ')}`
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-6">
      <div>
        <p className="text-xs uppercase tracking-[0.28em] text-[var(--text-muted)]">{schoolName || 'School name not configured'}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] capitalize">{label}</h1>
      </div>
    </div>
  )
}

export function AppShell() {
  const navigate = useNavigate()
  const user = useAppStore((state) => state.user)
  const schoolName = useAppStore((state) => state.schoolName)
  const setSchoolName = useAppStore((state) => state.setSchoolName)
  const theme = useAppStore((state) => state.theme)
  const toggleTheme = useAppStore((state) => state.toggleTheme)
  const sidebarCollapsed = useAppStore((state) => state.sidebarCollapsed)
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const toggleSidebar = useAppStore((state) => state.toggleSidebar)
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen)
  const toggleSidebarCollapsed = useAppStore((state) => state.toggleSidebarCollapsed)
  const logout = useAppStore((state) => state.logout)
  const pushToast = useAppStore((state) => state.pushToast)

  const role = user?.role ?? 'guest'
  const visibleNavigation = getSidebarNavigation(role)

  useEffect(() => {
    let active = true
    http.get('/schools').then((response) => {
      if (active) setSchoolName(response.data?.school?.school_name ?? '')
    }).catch(() => {
      if (active) setSchoolName('')
    })
    return () => { active = false }
  }, [setSchoolName])

  function handleLogout() {
    logout()
    pushToast({ type: 'info', title: 'Logged out', description: 'Your session was ended locally.' })
    navigate('/auth/login')
  }

  return (
    <div className="flex min-h-screen">
      <ToastCenter />

      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar backdrop"
          className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={classNames(
          'srms-scrollbar glass-panel fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r p-4 transition-transform duration-300 lg:sticky lg:translate-x-0',
          sidebarCollapsed ? 'lg:w-24' : 'lg:w-72',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex items-center justify-between gap-3 px-2 py-2">
          <div className={classNames('flex items-center gap-3', sidebarCollapsed ? 'lg:justify-center' : '')}>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-lg shadow-emerald-950/20">
              <Shield className="h-5 w-5" />
            </div>
            {!sidebarCollapsed ? (
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[var(--text-muted)]">School Portal</p>
                <p className="font-semibold text-[var(--text)]">{schoolName ? `${schoolName} SRMS` : 'SRMS'}</p>
              </div>
            ) : null}
          </div>

          <Button variant="ghost" size="sm" className="hidden lg:inline-flex" onClick={toggleSidebarCollapsed} aria-label="Collapse sidebar">
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>

        <nav className="mt-6 flex-1 space-y-1 overflow-y-auto pr-1">
          {visibleNavigation.map((item) => (
            <SidebarLink
              key={item.path}
              item={item}
              collapsed={sidebarCollapsed}
              onNavigate={() => setSidebarOpen(false)}
            />
          ))}
        </nav>

        <div className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface-strong)] p-4">
          {!sidebarCollapsed ? (
            <>
              <p className="text-sm font-semibold text-[var(--text)]">Need a quick sync?</p>
              <p className="mt-1 text-xs leading-6 text-[var(--text-muted)]">
                Review pending approvals, result status, and notification queues from the dashboard.
              </p>
            </>
          ) : null}
          <Button className={classNames('mt-4 w-full', sidebarCollapsed ? 'px-2' : '')} variant="secondary">
            {sidebarCollapsed ? 'SRMS' : 'Open activity board'}
          </Button>
        </div>

        <Button variant="ghost" className="mt-3 w-full justify-start rounded-2xl px-3 py-3 text-left text-[var(--text-muted)] hover:text-[var(--text)]" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          {!sidebarCollapsed ? <span>Logout</span> : null}
        </Button>

        <footer className={classNames('mt-4 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]', sidebarCollapsed ? 'lg:text-center' : '')}>
          {!sidebarCollapsed ? `© 2026 ${schoolName || 'School'}` : '© 2026'}
        </footer>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-strong)_82%,transparent_18%)] backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-4 sm:px-6">
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={toggleSidebar} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>

            <div className="relative hidden flex-1 items-center lg:flex">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="search"
                placeholder="Search students, teachers, results, reports..."
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--brand)] focus:ring-4 focus:ring-[var(--brand-soft)]"
              />
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Button variant="ghost" size="sm" onClick={() => pushToast({ type: 'info', title: 'Notifications refreshed', description: 'Latest updates synced locally.' })} aria-label="Notifications">
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">3</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={toggleTheme} aria-label="Toggle dark mode">
                {theme === 'dark' ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
              </Button>

              <button
                type="button"
                className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-strong)] px-3 py-2 text-left transition hover:shadow-sm"
                onClick={() => pushToast({ type: 'success', title: 'Profile menu', description: 'Profile actions can be expanded here.' })}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--brand-soft)] font-semibold text-[var(--brand-strong)]">
                  {user?.name
                    ? user.name
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')
                    : 'AD'}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold text-[var(--text)]">{user?.name ?? 'Administrator'}</p>
                  <p className="text-xs text-[var(--text-muted)] capitalize">{user?.role ?? 'admin'}</p>
                </div>
                <ChevronDown className="hidden h-4 w-4 text-[var(--text-muted)] sm:block" />
              </button>

              <Button variant="danger" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                <span className="hidden lg:inline">Logout</span>
              </Button>
            </div>
          </div>
        </header>

          <ModuleHeader schoolName={schoolName} />

        <main className="srms-scrollbar flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-[var(--border)] px-4 py-4 text-sm text-[var(--text-muted)] sm:px-6 lg:px-8">
          Built for role-based administration, responsive reporting, and safe publication workflows.
        </footer>
      </div>
    </div>
  )
}