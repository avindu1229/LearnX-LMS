import { api } from '../../lib/api'

export interface Notification {
  id: number
  title: string
  message: string
  link: string | null
  isRead: boolean
  createdAt: string
}

export const engagementApi = {
  notifications: () => api.get<{ items: Notification[]; unread: number }>('/notifications'),
  markRead: (id: number) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
}
