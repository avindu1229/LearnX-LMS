import { api, query } from '../../../lib/api'

/** The kinds of notifications. */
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

/** One notification. */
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

/** One kind of notification, switched on or off. */
export interface Preference {
  category: NotificationCategory
  inAppEnabled: boolean
  emailEnabled: boolean
  locked: boolean
}

/** Calls for notifications. */
export const notificationsApi = {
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
}

/** The names of the notification kinds. */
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
