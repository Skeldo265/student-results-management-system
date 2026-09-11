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
  UserRound,
  Users,
} from 'lucide-react'

const adminNavigation = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Students', path: '/admin/students', icon: School },
  { label: 'Teachers', path: '/admin/teachers', icon: Users },
  { label: 'Classes', path: '/admin/classes', icon: GraduationCap },
  { label: 'Subjects', path: '/admin/subjects', icon: BookOpen },
  { label: 'Examinations', path: '/admin/examinations', icon: ClipboardCheck },
  { label: 'Marks', path: '/admin/marks', icon: ClipboardCheck },
  { label: 'Results', path: '/admin/results', icon: BarChart3 },
  { label: 'Notifications', path: '/admin/notifications', icon: MessageSquareMore },
  { label: 'Users', path: '/admin/users', icon: ShieldUser },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
]

const teacherNavigation = [
  { label: 'Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard },
  { label: 'My Classes', path: '/teacher/classes', icon: GraduationCap },
  { label: 'My Students', path: '/teacher/students', icon: School },
  { label: 'Subjects', path: '/teacher/subjects', icon: BookOpen },
  { label: 'Examinations', path: '/teacher/examinations', icon: ClipboardCheck },
  { label: 'Enter Marks', path: '/teacher/marks', icon: ClipboardCheck },
  { label: 'Results', path: '/teacher/results', icon: BarChart3 },
  { label: 'Notifications', path: '/teacher/notifications', icon: MessageSquareMore },
  { label: 'Profile', path: '/teacher/profile', icon: UserRound },
]

const studentNavigation = [
  { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
  { label: 'My Results', path: '/student/results', icon: BarChart3 },
  { label: 'Performance', path: '/student/performance', icon: GraduationCap },
  { label: 'Examinations', path: '/student/examinations', icon: ClipboardCheck },
  { label: 'Notifications', path: '/student/notifications', icon: MessageSquareMore },
  { label: 'Profile', path: '/student/profile', icon: UserRound },
]

const parentNavigation = [
  { label: 'Dashboard', path: '/parent/dashboard', icon: LayoutDashboard },
  { label: 'Child Results', path: '/parent/results', icon: BarChart3 },
  { label: 'Performance', path: '/parent/performance', icon: GraduationCap },
  { label: 'Notifications', path: '/parent/notifications', icon: MessageSquareMore },
  { label: 'Profile', path: '/parent/profile', icon: UserRound },
]

const navigationByRole = {
  admin: adminNavigation,
  teacher: teacherNavigation,
  student: studentNavigation,
  parent: parentNavigation,
}

export function getSidebarNavigation(role) {
  return navigationByRole[role] ?? adminNavigation
}