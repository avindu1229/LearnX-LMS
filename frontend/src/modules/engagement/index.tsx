import { Award, Bell, CreditCard, Megaphone, Receipt, ShoppingCart, Store, Trophy, Zap } from 'lucide-react'
import type { AppModule } from '../../app/types'
import {
  AchievementsPage,
  AdminEngagementPage,
  AnnouncementsPage,
  BadgesWidget,
  LeaderboardPage,
  LeaderboardWidget,
} from './EngagementPages'
import { NotificationsPage, NotificationsWidget } from './NotificationsPage'
import { AdminPaymentsPage, CartPage, MarketplacePage, PaymentsPage } from './RegistrationPages'

/**
 * Module 5 — Engagement, Communication & Course Registration (owner: M5).
 * Notifications, announcements, XP/badges/streaks, leaderboard, course marketplace, cart, bank-slip payments and admin verification.
 */
export const engagementModule: AppModule = {
  name: 'Engagement',
  number: 5,
  section: { student: 'Enrol & rewards', lecturer: 'Messages', admin: 'Payments & news' },
  sectionHint: {
    student: 'Join courses, payments, badges and news',
    lecturer: 'Announcements and notifications',
    admin: 'Payments, engagement and announcements',
  },
  sidebarOrder: { student: 40, lecturer: 40, admin: 30 },
  routes: [
    { path: '/notifications', element: <NotificationsPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/student/register-courses', roles: ['student'], element: <MarketplacePage /> },
    { path: '/student/cart', roles: ['student'], element: <CartPage /> },
    { path: '/student/payments', roles: ['student'], element: <PaymentsPage /> },
    { path: '/student/achievements', roles: ['student'], element: <AchievementsPage /> },
    { path: '/student/leaderboard', roles: ['student'], element: <LeaderboardPage /> },
    { path: '/announcements', roles: ['student', 'lecturer', 'admin'], element: <AnnouncementsPage /> },
    { path: '/admin/payments', roles: ['admin'], element: <AdminPaymentsPage /> },
    { path: '/admin/engagement', roles: ['admin'], element: <AdminEngagementPage /> },
  ],
  nav: [
    { label: 'Course marketplace', to: '/student/register-courses', roles: ['student'], icon: Store },
    { label: 'Cart & checkout', to: '/student/cart', roles: ['student'], icon: ShoppingCart },
    { label: 'My payments', to: '/student/payments', roles: ['student'], icon: Receipt },
    { label: 'Achievements', to: '/student/achievements', roles: ['student'], icon: Award },
    { label: 'Leaderboard', to: '/student/leaderboard', roles: ['student'], icon: Trophy },
    { label: 'Payment verification', to: '/admin/payments', roles: ['admin'], icon: CreditCard },
    { label: 'Engagement', to: '/admin/engagement', roles: ['admin'], icon: Zap },
    {
      label: 'Announcements',
      to: '/announcements',
      roles: ['student', 'lecturer', 'admin'],
      icon: Megaphone,
    },
    { label: 'Notifications', to: '/notifications', roles: ['student', 'lecturer', 'admin'], icon: Bell },
  ],
  widgets: [
    {
      id: 'notifications',
      roles: ['student', 'lecturer', 'admin'],
      component: NotificationsWidget,
      order: 30,
    },
    { id: 'leaderboard', roles: ['student'], component: LeaderboardWidget, order: 25 },
    { id: 'badges', roles: ['student'], component: BadgesWidget, order: 35 },
  ],
}
