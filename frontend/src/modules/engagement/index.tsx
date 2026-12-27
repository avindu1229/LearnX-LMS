import { Award, Bell, CreditCard, Megaphone, Receipt, ShoppingCart, Store, Trophy, Zap } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { AchievementsPage } from './achievements/AchievementsPage'
import { AdminEngagementPage } from './achievements/AdminEngagementPage'
import { AnnouncementsPage } from './announcements/AnnouncementsPage'
import { AnnouncementsWidget } from './announcements/AnnouncementsWidget'
import { BadgesWidget } from './achievements/BadgesWidget'
import { LeaderboardPage } from './achievements/LeaderboardPage'
import { LeaderboardWidget } from './achievements/LeaderboardWidget'
import { NotificationsPage } from './notifications/NotificationsPage'
import { NotificationsWidget } from './notifications/NotificationsWidget'
import { AdminPaymentsPage } from './paymentReview/AdminPaymentsPage'
import { LecturerPaymentsPage } from './paymentReview/LecturerPaymentsPage'
import { LecturerPaymentsWidget } from './paymentReview/LecturerPaymentsWidget'
import { PaymentReviewPage } from './paymentReview/PaymentReviewPage'
import { CartPage } from './cart/CartPage'
import { CatalogCoursePage } from './marketplace/CatalogCoursePage'
import { MarketplacePage } from './marketplace/MarketplacePage'
import { PaymentPage } from './payments/PaymentPage'
import { PaymentsPage } from './payments/PaymentsPage'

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
    { path: '/student/register-courses/:courseId', roles: ['student'], element: <CatalogCoursePage /> },
    { path: '/student/cart', roles: ['student'], element: <CartPage /> },
    { path: '/student/payments', roles: ['student'], element: <PaymentsPage /> },
    { path: '/student/payments/:paymentId', roles: ['student'], element: <PaymentPage /> },
    { path: '/student/achievements', roles: ['student'], element: <AchievementsPage /> },
    { path: '/student/leaderboard', roles: ['student'], element: <LeaderboardPage /> },
    { path: '/announcements', roles: ['student', 'lecturer', 'admin'], element: <AnnouncementsPage /> },
    { path: '/admin/payments', roles: ['admin'], element: <AdminPaymentsPage /> },
    { path: '/admin/payments/:paymentId', roles: ['admin'], element: <PaymentReviewPage /> },
    { path: '/lecturer/payments', roles: ['lecturer'], element: <LecturerPaymentsPage /> },
    { path: '/lecturer/payments/:paymentId', roles: ['lecturer'], element: <PaymentReviewPage /> },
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
    {
      id: 'announcements',
      roles: ['student', 'lecturer', 'admin'],
      component: AnnouncementsWidget,
      order: 31,
    },
    { id: 'lecturer-payments', roles: ['lecturer'], component: LecturerPaymentsWidget, order: 90 },
    { id: 'badges', roles: ['student'], component: BadgesWidget, order: 35 },
  ],
}
