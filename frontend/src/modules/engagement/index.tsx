import { Award, Bell, CreditCard, Megaphone, ShoppingCart, Trophy } from 'lucide-react'
import { placeholderWidget } from '../../components/PlaceholderWidget'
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
    { label: 'Course registration', to: '/student/register-courses', roles: ['student'], icon: ShoppingCart, group: 'Learning' },
    { label: 'Announcements', to: '/lecturer/announcements', roles: ['lecturer'], icon: Megaphone, group: 'Teaching' },
    { label: 'Payments', to: '/admin/payments', roles: ['admin'], icon: CreditCard, group: 'Manage' },
    { label: 'Notifications', to: '/notifications', roles: ['student', 'lecturer', 'admin'], icon: Bell, group: 'Account' },
  ],
  widgets: [
    { id: 'notifications', roles: ['student', 'lecturer', 'admin'], component: NotificationsWidget, order: 30 },
    { id: 'leaderboard', roles: ['student'], component: placeholderWidget('Leaderboard', 'Module 5', 'Top students by XP in your courses.', { preview: 'leaderboard', icon: Trophy }), order: 25 },
    { id: 'badges', roles: ['student'], component: placeholderWidget('My badges', 'Module 5', 'Badges you earn by learning.', { preview: 'badges', icon: Award }), order: 35 },
  ],
}
