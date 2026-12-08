import { Award, Bell, CreditCard, Megaphone, Receipt, ShoppingCart, Store, Trophy, Zap } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { placeholderWidget } from '../../components/PlaceholderWidget'
import { ComingSoon } from '../../components/ui'
import { NotificationsPage, NotificationsWidget } from './NotificationsPage'

const M = 'Module 5'

/**
 * Module 5 — Engagement, Communication & Course Registration (owner: M5).
 * Pages come from the Module 5 guide (section 24, Figma design plan). Replace each ComingSoon with the real page.
 */
export const engagementModule: AppModule = {
  name: 'Engagement',
  number: 5,
  section: { student: 'Enrol & rewards', lecturer: 'Messages', admin: 'Payments & news' },
  sectionHint: { student: 'Join courses, payments, badges and news', lecturer: 'Announcements and notifications', admin: 'Payments, engagement and announcements' },
  sidebarOrder: { student: 40, lecturer: 40, admin: 30 },
  routes: [
    { path: '/notifications', element: <NotificationsPage />, roles: ['student', 'lecturer', 'admin'] },
    {
      path: '/student/register-courses', roles: ['student'],
      element: <ComingSoon title="Course marketplace" owner={M} icon={Store} features={[
        'Search and filter courses', 'Course cards: lecturer, period, monthly price', 'Course details with topic preview', 'Add to cart',
      ]}>Find and register for courses.</ComingSoon>,
    },
    {
      path: '/student/cart', roles: ['student'],
      element: <ComingSoon title="Cart & checkout" owner={M} icon={ShoppingCart} features={[
        'Courses in your cart, remove items, total', 'Registration summary and price breakdown',
        'Bank transfer instructions with a unique reference', 'Upload payment slip',
      ]}>Register and pay by bank transfer.</ComingSoon>,
    },
    {
      path: '/student/payments', roles: ['student'],
      element: <ComingSoon title="My payments" owner={M} icon={Receipt} features={[
        'Pending, approved and rejected payments', 'Payment details and slip', 'Reason if a payment was rejected',
      ]}>Track your payment slips.</ComingSoon>,
    },
    {
      path: '/student/achievements', roles: ['student'],
      element: <ComingSoon title="Achievements" owner={M} icon={Award} features={[
        'Badges: earned and still to earn', 'XP total and XP history', 'Current and longest study streak',
      ]}>Badges, XP and streaks.</ComingSoon>,
    },
    {
      path: '/student/leaderboard', roles: ['student'],
      element: <ComingSoon title="Leaderboard" owner={M} icon={Trophy} features={[
        'Rank by XP in each course or class', 'Your own position highlighted', 'Weekly and all-time views',
      ]}>See how you compare with classmates.</ComingSoon>,
    },
    {
      path: '/announcements', roles: ['student', 'lecturer', 'admin'],
      element: <ComingSoon title="Announcements" owner={M} icon={Megaphone} features={[
        'Lecturers and admins create, edit and publish announcements', 'Course, title, message and priority',
        'Students see announcements for their courses', 'Sends a notification (and email if turned on)',
      ]}>News from lecturers and the LearnX team.</ComingSoon>,
    },
    {
      path: '/admin/payments', roles: ['admin'],
      element: <ComingSoon title="Payment verification" owner={M} icon={CreditCard} features={[
        'Pending, approved and rejected counts and list', 'View payment details and slip securely',
        'Approve: the course registration becomes active', 'Reject with a reason',
      ]}>Check payment slips and activate registrations.</ComingSoon>,
    },
    {
      path: '/admin/engagement', roles: ['admin'],
      element: <ComingSoon title="Engagement snapshot" owner={M} icon={Zap} features={[
        'XP, badge and streak participation', 'Most active courses', 'Notification and email delivery overview',
      ]}>How engaged students are across the platform.</ComingSoon>,
    },
  ],
  nav: [
    { label: 'Course marketplace', to: '/student/register-courses', roles: ['student'], icon: Store },
    { label: 'Cart & checkout', to: '/student/cart', roles: ['student'], icon: ShoppingCart },
    { label: 'My payments', to: '/student/payments', roles: ['student'], icon: Receipt },
    { label: 'Achievements', to: '/student/achievements', roles: ['student'], icon: Award },
    { label: 'Leaderboard', to: '/student/leaderboard', roles: ['student'], icon: Trophy },
    { label: 'Payment verification', to: '/admin/payments', roles: ['admin'], icon: CreditCard },
    { label: 'Engagement', to: '/admin/engagement', roles: ['admin'], icon: Zap },
    { label: 'Announcements', to: '/announcements', roles: ['student', 'lecturer', 'admin'], icon: Megaphone },
    { label: 'Notifications', to: '/notifications', roles: ['student', 'lecturer', 'admin'], icon: Bell },
  ],
  widgets: [
    { id: 'notifications', roles: ['student', 'lecturer', 'admin'], component: NotificationsWidget, order: 30 },
    { id: 'leaderboard', roles: ['student'], component: placeholderWidget('Leaderboard', M, 'Top students by XP in your courses.', { preview: 'leaderboard', icon: Trophy }), order: 25 },
    { id: 'badges', roles: ['student'], component: placeholderWidget('My badges', M, 'Badges you earn by learning.', { preview: 'badges', icon: Award }), order: 35 },
  ],
}
