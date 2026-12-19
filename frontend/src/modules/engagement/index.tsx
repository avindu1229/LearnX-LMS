import type { AppModule } from '../../app/types'
import { AnnouncementsPage } from './AnnouncementsPage'
import { CourseRegistrationPage } from './CourseRegistrationPage'
import { GamificationPage, GamificationWidget } from './GamificationPage'
import { NotificationsPage, NotificationsWidget } from './NotificationsPage'
import { PaymentVerificationPage } from './PaymentVerificationPage'

/** Module 5 — Engagement, notifications & course registration (owner: M5). */
export const engagementModule: AppModule = {
  name: 'Engagement',
  routes: [
    { path: '/notifications', element: <NotificationsPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/announcements', element: <AnnouncementsPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/student/gamification', element: <GamificationPage />, roles: ['student'] },
    { path: '/student/register-courses', element: <CourseRegistrationPage />, roles: ['student'] },
    { path: '/lecturer/announcements', element: <AnnouncementsPage />, roles: ['lecturer'] },
    { path: '/lecturer/payments', element: <PaymentVerificationPage />, roles: ['lecturer'] },
    { path: '/admin/announcements', element: <AnnouncementsPage />, roles: ['admin'] },
    { path: '/admin/payments', element: <PaymentVerificationPage />, roles: ['admin'] },
  ],
  nav: [
    { label: 'Course registration', to: '/student/register-courses', roles: ['student'], icon: '🛒' },
    { label: 'Achievements', to: '/student/gamification', roles: ['student'], icon: '🏆' },
    { label: 'Announcements', to: '/announcements', roles: ['student'], icon: '📣' },
    { label: 'Announcements', to: '/lecturer/announcements', roles: ['lecturer'], icon: '📣' },
    { label: 'Payment verification', to: '/lecturer/payments', roles: ['lecturer'], icon: '💳' },
    { label: 'Announcements', to: '/admin/announcements', roles: ['admin'], icon: '📣' },
    { label: 'Payments', to: '/admin/payments', roles: ['admin'], icon: '💳' },
    { label: 'Notifications', to: '/notifications', roles: ['student', 'lecturer', 'admin'], icon: '🔔' },
  ],
  widgets: [
    { id: 'gamification', roles: ['student'], component: GamificationWidget, order: 15 },
    { id: 'notifications', roles: ['student', 'lecturer', 'admin'], component: NotificationsWidget, order: 30 },
  ],
}
