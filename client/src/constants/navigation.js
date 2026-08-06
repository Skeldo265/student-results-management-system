import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  MessageSquareMore,
  Settings,
  ShieldUser,
  School,
  Users,
} from 'lucide-react'

export const sidebarNavigation = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Students', path: '/students', icon: School, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Teachers', path: '/teachers', icon: Users, roles: ['admin', 'staff'] },
  { label: 'Classes', path: '/classes', icon: GraduationCap, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Subjects', path: '/subjects', icon: BookOpen, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Academic Years', path: '/academic-years', icon: BarChart3, roles: ['admin', 'staff'] },
  { label: 'Terms', path: '/terms', icon: ClipboardCheck, roles: ['admin', 'staff'] },
  { label: 'Examinations', path: '/examinations', icon: ClipboardCheck, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Marks Entry', path: '/marks-entry', icon: ClipboardCheck, roles: ['admin', 'teacher'] },
  { label: 'Results', path: '/results', icon: BarChart3, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Report Cards', path: '/report-cards', icon: MessageSquareMore, roles: ['admin', 'teacher', 'staff'] },
  { label: 'Notifications', path: '/notifications', icon: MessageSquareMore, roles: ['admin', 'staff'] },
  { label: 'Users', path: '/users', icon: ShieldUser, roles: ['admin'] },
  { label: 'Settings', path: '/settings', icon: Settings, roles: ['admin', 'staff'] },
]