import { Clock, ShieldCheck, ShieldPlus, UserCheck, UserPlus, UserRound, Users } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { CreateAdminPage } from './admin/CreateAdminPage'
import { CreateLecturerPage } from './admin/CreateLecturerPage'
import { LecturerApprovalsPage } from './admin/LecturerApprovalsPage'
import { SecurityActivityPage } from './admin/SecurityActivityPage'
import { UserDetailsPage } from './admin/UserDetailsPage'
import { UsersPage } from './admin/UsersPage'
import { MyActivityPage } from './profile/MyActivityPage'
import { ProfilePage } from './profile/ProfilePage'
import { AccountWidget } from './widgets/AccountWidget'
import { AdminStatsWidget } from './widgets/AdminStatsWidget'
import { FailedSignInsWidget } from './widgets/FailedSignInsWidget'
import { QuickAdminActionsWidget } from './widgets/QuickAdminActionsWidget'
import { RecentActivityWidget } from './widgets/RecentActivityWidget'
import { UsersByRoleWidget } from './widgets/UsersByRoleWidget'

/** Module 1 — User & Platform Management (owner: M1). Public pages (login, register…) are in app/router.tsx. */
export const identityModule: AppModule = {
  name: 'Identity',
  number: 1,
  section: { student: 'My account', lecturer: 'My account', admin: 'People & security' },
  sectionHint: {
    student: 'Profile and password',
    lecturer: 'Profile and sign-in history',
    admin: 'Users, approvals and sign-in logs',
  },
  sidebarOrder: { student: 90, lecturer: 90, admin: 10 },
  routes: [
    { path: '/profile', element: <ProfilePage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/activity', element: <MyActivityPage />, roles: ['lecturer', 'admin'] },
    { path: '/admin/users', element: <UsersPage />, roles: ['admin'] },
    { path: '/admin/users/:id', element: <UserDetailsPage />, roles: ['admin'] },
    { path: '/admin/lecturers/new', element: <CreateLecturerPage />, roles: ['admin'] },
    { path: '/admin/lecturers/pending', element: <LecturerApprovalsPage />, roles: ['admin'] },
    { path: '/admin/admins/new', element: <CreateAdminPage />, roles: ['admin'], superAdminOnly: true },
    { path: '/admin/activity', element: <SecurityActivityPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'Users', to: '/admin/users', roles: ['admin'], icon: Users },
    { label: 'Create lecturer', to: '/admin/lecturers/new', roles: ['admin'], icon: UserPlus },
    { label: 'Lecturer approvals', to: '/admin/lecturers/pending', roles: ['admin'], icon: UserCheck },
    { label: 'Add admin', to: '/admin/admins/new', roles: ['admin'], icon: ShieldPlus, superAdminOnly: true },
    { label: 'Security activity', to: '/admin/activity', roles: ['admin'], icon: ShieldCheck },
    { label: 'My profile', to: '/profile', roles: ['student', 'lecturer', 'admin'], icon: UserRound },
    { label: 'Account activity', to: '/activity', roles: ['lecturer'], icon: Clock },
  ],
  widgets: [
    { id: 'admin-stats', roles: ['admin'], component: AdminStatsWidget, order: 0, wide: true },
    { id: 'admin-roles', roles: ['admin'], component: UsersByRoleWidget, order: 8 },
    { id: 'admin-quick', roles: ['admin'], component: QuickAdminActionsWidget, order: 10 },
    { id: 'admin-failed', roles: ['admin'], component: FailedSignInsWidget, order: 20 },
    { id: 'account', roles: ['lecturer'], component: AccountWidget, order: 90 },
    { id: 'recent-activity', roles: ['lecturer'], component: RecentActivityWidget, order: 95 },
  ],
}
