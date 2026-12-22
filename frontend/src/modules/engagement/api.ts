import { api, query } from '../../lib/api'
import type { Paged, PersonRef } from '../courses/api'

/** Module 5 types (API_CONTRACT.md §10.1). */
export type NotificationCategory =
  | 'EXAM'
  | 'RESULT'
  | 'COURSE'
  | 'MATERIAL'
  | 'RECOMMENDATION'
  | 'ACHIEVEMENT'
  | 'ANNOUNCEMENT'
  | 'SYSTEM'
  | 'SECURITY'
  | 'PAYMENT'
export interface Notification {
  id: number
  category: NotificationCategory
  title: string
  message: string
  link: string | null
  referenceType?: string | null
  referenceId?: number | null
  isRead: boolean
  createdAt: string
}
export interface Preference {
  category: NotificationCategory
  inAppEnabled: boolean
  emailEnabled: boolean
  locked: boolean
}
export interface Announcement {
  id: number
  courseId?: number | null
  courseTitle?: string | null
  title: string
  content: string
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT'
  author: PersonRef
  publishedAt: string
  expiresAt?: string | null
  canEdit: boolean
}
export interface Engagement {
  xp: number
  level: number
  levelProgress: { current: number; target: number }
  currentStreak: number
  longestStreak: number
  lastActivityDate?: string | null
  badgesEarned: number
  badgesTotal: number
  xpThisWeek: number
}
export interface BadgeItem {
  id: number
  code: string
  name: string
  description: string
  icon: string
  earned: boolean
  earnedAt?: string | null
  progress: { current: number; target: number }
}
export interface Leaderboard {
  entries: { rank: number; displayName: string; initials: string; xp: number; isMe: boolean }[]
  me?: { rank: number; xp: number } | null
}
export interface CatalogCourse {
  id: number
  courseCode: string
  title: string
  description?: string | null
  subject?: { id: number; name: string } | null
  lecturer: PersonRef
  topicCount: number
  periods: { pricingId: number; period: string; label: string; price: number; currency: 'LKR' }[]
  myStatus: 'NONE' | 'IN_CART' | 'PENDING' | 'ACTIVE'
}
export interface Cart {
  items: {
    id: number
    pricingId: number
    courseId: number
    courseCode: string
    courseTitle: string
    period: string
    periodLabel: string
    price: number
    priceChanged: boolean
  }[]
  total: number
  currency: 'LKR'
}
export interface Registration {
  id: number
  courseId: number
  courseTitle: string
  period: string
  price: number
  status: string
  paymentId: number
  reference: string
  createdAt: string
}
export interface Payment {
  id: number
  reference: string
  amount: number
  currency: 'LKR'
  status: 'AWAITING_SLIP' | 'PENDING' | 'APPROVED' | 'REJECTED'
  paymentMethod?: string | null
  paymentDate?: string | null
  submittedAt?: string | null
  verifiedAt?: string | null
  verifiedBy?: PersonRef | null
  rejectionReason?: string | null
  createdAt: string
  registrations: Registration[]
  slips: { id: number; fileName: string; uploadedAt: string }[]
  student?: { id: number; fullName: string; studentNumber?: string | null } | null
}
export interface Bank {
  bankName: string
  accountName: string
  accountNumber: string
  branch: string
}
export interface PricingRow {
  id: number
  period: string
  label: string
  price: number
  isActive: boolean
  registrations: number
}

export const engagementApi = {
  notifications: (f: { category?: string; unreadOnly?: boolean; page?: number } = {}) =>
    api.get<{ items: Notification[]; unread: number; total: number; page: number; pageSize: number }>(
      `/notifications${query({ category: f.category, unreadOnly: f.unreadOnly ? 'true' : undefined, page: f.page })}`,
    ),
  unreadCount: () => api.get<{ unread: number }>('/notifications/unread-count'),
  markRead: (id: number) => api.post(`/notifications/${id}/read`),
  markAllRead: (category?: string) => api.post('/notifications/read-all', { category }),
  deleteNotification: (id: number) => api.delete(`/notifications/${id}`),
  preferences: () => api.get<Preference[]>('/notifications/preferences'),
  savePreferences: (preferences: Preference[]) =>
    api.put<Preference[]>('/notifications/preferences', { preferences }),

  announcements: (page = 1) => api.get<Paged<Announcement>>(`/announcements${query({ page })}`),
  createAnnouncement: (a: {
    courseId?: number | null
    title: string
    content: string
    priority: string
    expiresAt?: string | null
    sendEmail: boolean
  }) => api.post<Announcement>('/announcements', a),
  updateAnnouncement: (
    id: number,
    a: {
      courseId?: number | null
      title: string
      content: string
      priority: string
      expiresAt?: string | null
      sendEmail: boolean
    },
  ) => api.put<Announcement>(`/announcements/${id}`, a),
  deleteAnnouncement: (id: number) => api.delete(`/announcements/${id}`),

  engagement: () => api.get<Engagement>('/me/engagement'),
  badges: () => api.get<BadgeItem[]>('/me/badges'),
  points: (page = 1) =>
    api.get<
      Paged<{ id: number; points: number; sourceType: string; description: string; createdAt: string }>
    >(`/me/points/history${query({ page })}`),
  streak: (days = 84) =>
    api.get<{ currentStreak: number; longestStreak: number; days: { date: string; activities: number }[] }>(
      `/me/streak?days=${days}`,
    ),
  leaderboard: (courseId: number, period: string) =>
    api.get<Leaderboard>(`/courses/${courseId}/leaderboard?period=${period}`),
  adminEngagement: () =>
    api.get<{
      activeLearnersWeek: number
      xpAwardedWeek: number
      badgesAwardedWeek: number
      streakBuckets: { label: string; count: number }[]
      topBadges: { name: string; count: number }[]
    }>('/admin/engagement/overview'),

  catalog: (f: { search?: string; page?: number } = {}) =>
    api.get<Paged<CatalogCourse>>(`/catalog/courses${query(f)}`),
  catalogCourse: (id: number) =>
    api.get<{ course: CatalogCourse; topics: { name: string }[] }>(`/catalog/courses/${id}`),
  pricing: (courseId: number) => api.get<PricingRow[]>(`/courses/${courseId}/pricing`),
  addPricing: (courseId: number, period: string, price: number) =>
    api.post<PricingRow[]>(`/courses/${courseId}/pricing`, { period, price }),
  updatePricing: (id: number, price: number, isActive: boolean) =>
    api.put<PricingRow[]>(`/pricing/${id}`, { price, isActive }),
  cart: () => api.get<Cart>('/cart'),
  addToCart: (pricingId: number) => api.post<Cart>('/cart/items', { pricingId }),
  removeFromCart: (id: number) => api.delete<Cart>(`/cart/items/${id}`),
  checkout: () => api.post<{ payment: Payment; bank: Bank; instructions: string }>('/registrations/checkout'),
  registrations: () => api.get<Registration[]>('/me/registrations'),
  cancelRegistration: (id: number) => api.post<Registration>(`/registrations/${id}/cancel`),
  bank: () => api.get<Bank>('/payments/bank-details'),
  myPayments: () => api.get<Payment[]>('/me/payments'),
  uploadSlip: (paymentId: number, form: FormData) => api.upload<Payment>(`/payments/${paymentId}/slip`, form),
  slipUrl: (paymentId: number, slipId: number) => `/api/payments/${paymentId}/slips/${slipId}/download`,
  adminPayments: (f: { status?: string; search?: string; page?: number }) =>
    api.get<{
      counts: { pending: number; approvedToday: number; rejected: number; awaitingSlip: number }
      page: Paged<Payment>
    }>(`/admin/payments${query(f)}`),
  adminPayment: (id: number) =>
    api.get<{
      payment: Payment
      history: { action: string; by: string; at: string; reason?: string | null }[]
    }>(`/admin/payments/${id}`),
  approve: (id: number) => api.post<Payment>(`/admin/payments/${id}/approve`),
  reject: (id: number, reason: string) => api.post<Payment>(`/admin/payments/${id}/reject`, { reason }),
}

export const categoryLabel: Record<NotificationCategory, string> = {
  EXAM: 'Exams',
  RESULT: 'Results',
  COURSE: 'Courses',
  MATERIAL: 'Materials',
  RECOMMENDATION: 'Study tips',
  ACHIEVEMENT: 'Achievements',
  ANNOUNCEMENT: 'Announcements',
  SYSTEM: 'System',
  SECURITY: 'Security',
  PAYMENT: 'Payments',
}
