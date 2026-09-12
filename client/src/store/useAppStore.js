import { create } from 'zustand'

const localStorageApi = typeof window !== 'undefined' ? window.localStorage : null
const sessionStorageApi = typeof window !== 'undefined' ? window.sessionStorage : null

function readStorage(storage, key, fallback) {
  if (!storage) return fallback

  try {
    const value = storage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  if (!localStorageApi) return
  localStorageApi.setItem(key, JSON.stringify(value))
}

function removeStorage(key) {
  localStorageApi?.removeItem(key)
  sessionStorageApi?.removeItem(key)
}

function readAuthValue(key, fallback) {
  const readAuthStorage = (storage) => {
    if (!storage) return null

    const value = storage.getItem(key)
    if (!value) return null

    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }

  return readAuthStorage(localStorageApi) ?? readAuthStorage(sessionStorageApi) ?? fallback
}

function clearAuthStorage() {
  removeStorage('srms-token')
  removeStorage('srms-user')
}

function persistAuthSession(session, rememberMe) {
  clearAuthStorage()

  const targetStorage = rememberMe ? localStorageApi : sessionStorageApi

  if (!targetStorage) {
    return
  }

  targetStorage.setItem('srms-token', session.token)
  targetStorage.setItem('srms-user', JSON.stringify(session.user))
}

const initialTheme =
  readStorage(localStorageApi, 'srms-theme', null) ??
  (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light')

const initialToken = readAuthValue('srms-token', null)
const initialUser = readAuthValue('srms-user', null)

const initialCollapsed = readStorage(localStorageApi, 'srms-sidebar-collapsed', false)

export const useAppStore = create((set, get) => ({
  theme: initialTheme,
  sidebarCollapsed: initialCollapsed,
  sidebarOpen: false,
  authToken: initialToken,
  isAuthenticated: Boolean(initialToken),
  user: initialUser,
  schoolName: '',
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
  login(session) {
    const nextUser = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role,
      mustChangePassword: Boolean(session.user.mustChangePassword),
    }

    persistAuthSession({ token: session.token, user: nextUser }, session.rememberMe)
    set({ user: nextUser, authToken: session.token, isAuthenticated: true })
  },
  setAuthSession(session) {
    get().login(session)
  },
  updateUser(user) {
    const nextUser = { ...get().user, ...user }
    if (localStorageApi?.getItem('srms-user')) localStorageApi.setItem('srms-user', JSON.stringify(nextUser))
    if (sessionStorageApi?.getItem('srms-user')) sessionStorageApi.setItem('srms-user', JSON.stringify(nextUser))
    set({ user: nextUser })
  },
  setSchoolName(schoolName) {
    set({ schoolName: schoolName ?? '' })
  },
  logout() {
    clearAuthStorage()
    set({ user: null, authToken: null, isAuthenticated: false, sidebarOpen: false })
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