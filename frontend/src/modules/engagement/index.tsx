import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { NotificationsPage, NotificationsWidget } from './NotificationsPage'

/** Module 5 — Engagement, notifications & course registration (owner: M5). */
export const engagementModule: AppModule = {
  name: 'Engagement',
  routes: [
    { path: '/notifications', element: <NotificationsPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/student/register-courses', element: <ComingSoon title="Course registration" owner="Module 5">Browse courses, add to cart and upload a payment slip.</ComingSoon>, roles: ['student'] },
    { path: '/lecturer/announcements', element: <ComingSoon title="Announcements" owner="Module 5">Send announcements to your students.</ComingSoon>, roles: ['lecturer'] },
    { path: '/admin/payments', element: <ComingSoon title="Payment verification" owner="Module 5">Check payment slips and activate enrolments.</ComingSoon>, roles: ['admin'] },
  ],
  nav: [
    { label: 'Course registration', to: '/student/register-courses', roles: ['student'], icon: '🛒' },
    { label: 'Announcements', to: '/lecturer/announcements', roles: ['lecturer'], icon: '📣' },
    { label: 'Payments', to: '/admin/payments', roles: ['admin'], icon: '💳' },
    { label: 'Notifications', to: '/notifications', roles: ['student', 'lecturer', 'admin'], icon: '🔔' },
  ],
  widgets: [
    { id: 'notifications', roles: ['student', 'lecturer', 'admin'], component: NotificationsWidget, order: 30 },
  ],
}
