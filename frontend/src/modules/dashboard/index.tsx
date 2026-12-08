import { LayoutDashboard } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { DashboardPage } from './DashboardPage'
import { WeeklyGoalWidget, LecturerKpis, SignInsWidget, StudentKpis } from './widgets'

export const dashboardModule: AppModule = {
  name: 'Dashboard',
  routes: [
    { path: '/student/dashboard', element: <DashboardPage />, roles: ['student'] },
    { path: '/lecturer/dashboard', element: <DashboardPage />, roles: ['lecturer'] },
    { path: '/admin/dashboard', element: <DashboardPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'Dashboard', to: '/student/dashboard', roles: ['student'], icon: LayoutDashboard, group: 'Overview' },
    { label: 'Dashboard', to: '/lecturer/dashboard', roles: ['lecturer'], icon: LayoutDashboard, group: 'Overview' },
    { label: 'Dashboard', to: '/admin/dashboard', roles: ['admin'], icon: LayoutDashboard, group: 'Overview' },
  ],
  widgets: [
    { id: 'student-kpis', roles: ['student'], component: StudentKpis, order: -10, wide: true },
    { id: 'weekly-goal', roles: ['student'], component: WeeklyGoalWidget, order: 6 },
    { id: 'lecturer-kpis', roles: ['lecturer'], component: LecturerKpis, order: -10, wide: true },
    { id: 'admin-signins', roles: ['admin'], component: SignInsWidget, order: 5, wide: true },
  ],
}
