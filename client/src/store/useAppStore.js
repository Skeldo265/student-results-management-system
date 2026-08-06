import { create } from 'zustand'

const storage = typeof window !== 'undefined' ? window.localStorage : null

function readStorage(key, fallback) {
  if (!storage) return fallback

  try {
    const value = storage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  if (!storage) return
  storage.setItem(key, JSON.stringify(value))
}

function removeStorage(key) {
  if (!storage) return
  storage.removeItem(key)
}

const initialTheme =
  readStorage('srms-theme', null) ??
  (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light')

const demoUser = readStorage('srms-user', {
  id: 'usr-001',
  name: 'Dr. Amina Okafor',
  role: 'admin',
  schoolName: 'Bluecrest Secondary School',
  email: 'admin@bluecrest.edu',
})

const initialCollapsed = readStorage('srms-sidebar-collapsed', false)

export const useAppStore = create((set, get) => ({
  theme: initialTheme,
  sidebarCollapsed: initialCollapsed,
  sidebarOpen: false,
  user: demoUser,
  notifications: [
    { id: 'ntf-1', title: 'Results approved', detail: 'Form 3 Science results were approved at 09:14.' },
    { id: 'ntf-2', title: 'New student added', detail: 'A transfer student was successfully onboarded.' },
    { id: 'ntf-3', title: 'Pending marks', detail: '8 classes still have pending exam entries.' },
  ],
  toasts: [],
  setTheme(theme) {
    writeStorage('srms-theme', theme)
    set({ theme })
  },
  toggleTheme() {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark'
    get().setTheme(nextTheme)
  },
  setSidebarOpen(sidebarOpen) {
    set({ sidebarOpen })
  },
  toggleSidebar() {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }))
  },
  setSidebarCollapsed(sidebarCollapsed) {
    writeStorage('srms-sidebar-collapsed', sidebarCollapsed)
    set({ sidebarCollapsed })
  },
  toggleSidebarCollapsed() {
    set((state) => {
      const nextValue = !state.sidebarCollapsed
      writeStorage('srms-sidebar-collapsed', nextValue)
      return { sidebarCollapsed: nextValue }
    })
  },
  login(user) {
    const nextUser = {
      id: user.id ?? 'usr-001',
      name: user.name ?? 'Dr. Amina Okafor',
      role: user.role ?? 'admin',
      schoolName: user.schoolName ?? 'Bluecrest Secondary School',
      email: user.email ?? 'admin@bluecrest.edu',
      avatar: user.avatar,
    }

    writeStorage('srms-user', nextUser)
    set({ user: nextUser })
  },
  logout() {
    removeStorage('srms-user')
    set({ user: null, sidebarOpen: false })
  },
  pushToast(toast) {
    const id = globalThis.crypto?.randomUUID?.() ?? String(Date.now())
    const nextToast = {
      id,
      type: toast.type ?? 'info',
      title: toast.title,
      description: toast.description,
    }

    set((state) => ({ toasts: [...state.toasts, nextToast] }))

    window.setTimeout(() => {
      get().dismissToast(id)
    }, toast.duration ?? 4200)
  },
  dismissToast(toastId) {
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== toastId) }))
  },
}))