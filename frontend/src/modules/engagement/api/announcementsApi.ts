import { api, query } from '../../../lib/api'
import type { Paged, PersonRef } from '../../courses/api/sharedTypes'

/** One announcement. */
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

/** Calls for announcements. */
export const announcementsApi = {
  announcements: (page = 1, courseId = 0) =>
    api.get<Paged<Announcement>>(`/announcements${query({ page, courseId: courseId || undefined })}`),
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
}
