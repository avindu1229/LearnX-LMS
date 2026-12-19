import type { AppModule } from '../../app/types'
import { CreateLecturerPage } from './admin/CreateLecturerPage'
import { LecturerApprovalsPage } from './admin/LecturerApprovalsPage'
import { SecurityActivityPage } from './admin/SecurityActivityPage'
import { UserDetailsPage } from './admin/UserDetailsPage'
import { UsersPage } from './admin/UsersPage'
import { MyActivityPage } from './pages/MyActivityPage'
import { ProfilePage } from './pages/ProfilePage'
import {
  AccountWidget, AdminStatsWidget, FailedSignInsWidget, QuickAdminActionsWidget, RecentActivityWidget,
} from './widgets'

/** Module 1 — User & Platform Management. Public pages (login, register…) are in app/router.tsx. */
export const identityModule: AppModule = {
  name: 'Identity',
  routes: [
    { path: '/profile', element: <ProfilePage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/activity', element: <MyActivityPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/admin/users', element: <UsersPage />, roles: ['admin'] },
    { path: '/admin/users/:id', element: <UserDetailsPage />, roles: ['admin'] },
    { path: '/admin/lecturers/new', element: <CreateLecturerPage />, roles: ['admin'] },
    { path: '/admin/lecturers/pending', element: <LecturerApprovalsPage />, roles: ['admin'] },
    { path: '/admin/activity', element: <SecurityActivityPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'Users', to: '/admin/users', roles: ['admin'], icon: '👥' },
    { label: 'Lecturer approvals', to: '/admin/lecturers/pending', roles: ['admin'], icon: '✅' },
    { label: 'Security activity', to: '/admin/activity', roles: ['admin'], icon: '🛡' },
    { label: 'My profile', to: '/profile', roles: ['student', 'lecturer', 'admin'], icon: '👤' },
    { label: 'Account activity', to: '/activity', roles: ['student', 'lecturer'], icon: '🕘' },
  ],
  widgets: [
    { id: 'admin-stats', roles: ['admin'], component: AdminStatsWidget, order: 0, wide: true },
    { id: 'admin-quick', roles: ['admin'], component: QuickAdminActionsWidget, order: 10 },
    { id: 'admin-failed', roles: ['admin'], component: FailedSignInsWidget, order: 20 },
    { id: 'account', roles: ['student', 'lecturer'], component: AccountWidget, order: 90 },
    { id: 'recent-activity', roles: ['student', 'lecturer'], component: RecentActivityWidget, order: 95 },
  ],
}
