import type { AccountStatus } from '../../../app/types'
import { api, query } from '../../../lib/api'
import type { Activity, Paged, Profile } from './profileApi'

/** The numbers on the admin's pages. */
export interface AdminStats {
  students: number
  lecturers: number
  admins: number
  pendingLecturers: number
  suspended: number
  deactivated: number
  courses: number
  loginsToday: number
  failedLoginsToday: number
  activeSessions: number
  newUsersThisWeek: number
}

/** If the server and the database are fine. */
export interface SystemHealth {
  database: 'OK' | 'ERROR'
  databaseLatencyMs: number
  migrationsApplied: number
  activeSessions: number
  emailConfigured: boolean
  serverTime: string
}

/** Everything that the activity log can show. */
export const ACTIVITY_TYPES = [
  'ACCOUNT_CREATED',
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'LOGIN_BLOCKED',
  'LOGOUT',
  'PASSWORD_CHANGED',
  'PASSWORD_RESET_REQUESTED',
  'PASSWORD_RESET',
  'PROFILE_UPDATED',
  'STATUS_CHANGED',
  'LECTURER_APPROVED',
  'LECTURER_REJECTED',
]

/** Calls for managing accounts (admin). */
export const usersApi = {
  stats: () => api.get<AdminStats>('/admin/stats'),
  users: (p: { search?: string; role?: string; status?: string; page: number }) =>
    api.get<Paged<Profile>>(`/admin/users${query(p)}`),
  user: (id: number) => api.get<{ profile: Profile; recentActivity: Activity[] }>(`/admin/users/${id}`),
  createLecturer: (body: {
    fullName: string
    email: string
    phone: string
    department: string
    qualification: string
    temporaryPassword: string
  }) => api.post<Profile>('/admin/lecturers', body),
  setTemporaryPassword: (id: number, temporaryPassword: string) =>
    api.post<void>(`/admin/lecturers/${id}/temporary-password`, { temporaryPassword }),
  createAdmin: (body: { fullName: string; email: string; temporaryPassword: string }) =>
    api.post<Profile>('/admin/admins', body),
  pendingLecturers: () => api.get<Profile[]>('/admin/lecturers/pending'),
  reviewLecturer: (id: number, approve: boolean, reason?: string) =>
    api.post<Profile>(`/admin/lecturers/${id}/${approve ? 'approve' : 'reject'}`, { reason }),
  changeStatus: (id: number, status: AccountStatus, reason?: string) =>
    api.post<Profile>(`/admin/users/${id}/status`, { status, reason }),
  activity: (p: { userId?: number; type?: string; page: number }) =>
    api.get<Paged<Activity>>(`/admin/activity${query(p)}`),
  health: () => api.get<SystemHealth>('/admin/health'),
}
