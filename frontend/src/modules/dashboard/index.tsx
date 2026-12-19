import type { AppModule } from '../../app/types'
import { DashboardPage } from './DashboardPage'

export const dashboardModule: AppModule = {
  name: 'Dashboard',
  routes: [
    { path: '/student/dashboard', element: <DashboardPage />, roles: ['student'] },
    { path: '/lecturer/dashboard', element: <DashboardPage />, roles: ['lecturer'] },
    { path: '/admin/dashboard', element: <DashboardPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'Dashboard', to: '/student/dashboard', roles: ['student'], icon: '🏠' },
    { label: 'Dashboard', to: '/lecturer/dashboard', roles: ['lecturer'], icon: '🏠' },
    { label: 'Dashboard', to: '/admin/dashboard', roles: ['admin'], icon: '🏠' },
  ],
  widgets: [],
}
