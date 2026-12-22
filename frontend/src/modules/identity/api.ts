import { api, query } from '../../lib/api'
import type { AccountStatus, Role } from '../../app/types'

export interface Profile {
  id: number
  fullName: string
  email: string
  role: Role
  status: AccountStatus
  createdAt: string
  studentNumber?: string | null
  institution?: string | null
  preferredLanguage?: 'EN' | 'SI' | 'BI' | null
  lecturerNumber?: string | null
  department?: string | null
  qualification?: string | null
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | null
}

export interface Activity {
  id: number
  userId: number | null
  userName: string | null
  activityType: string
  description: string | null
  actorName: string | null
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
}

export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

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

export interface SecuritySummary {
  lastSignInAt?: string | null
  lastSignInIp?: string | null
  failedSinceLastSignIn: number
  activeSessions: number
  passwordChangedAt?: string | null
}
export interface SessionInfo {
  createdAt: string
  expiresAt: string
  ipAddress?: string | null
  device: string
  isCurrent: boolean
}
export interface SystemHealth {
  database: 'OK' | 'ERROR'
  databaseLatencyMs: number
  migrationsApplied: number
  activeSessions: number
  emailConfigured: boolean
  serverTime: string
}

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

export const identityApi = {
  config: () => api.get<{ lecturerSelfRegistration: boolean }>('/auth/config'),
  /** The backend creates the student number (e.g. 001A) and returns it. */
  registerStudent: (body: {
    fullName: string
    email: string
    institution: string
    password: string
    preferredLanguage?: string
  }) => api.post<{ message: string; studentNumber?: string }>('/auth/register/student', body),
  registerLecturer: (body: {
    fullName: string
    email: string
    lecturerNumber: string
    department: string
    qualification: string
    password: string
  }) => api.post<{ message: string }>('/auth/register/lecturer', body),
  forgotPassword: (email: string) => api.post<{ message: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    api.post<{ message: string }>('/auth/reset-password', { token, newPassword }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),

  profile: () => api.get<Profile>('/profile'),
  updateProfile: (body: {
    fullName: string
    institution?: string
    department?: string
    qualification?: string
    preferredLanguage?: string
  }) => api.put<Profile>('/profile', body),
  securitySummary: () => api.get<SecuritySummary>('/profile/security-summary'),
  sessions: () => api.get<SessionInfo[]>('/profile/sessions'),
  signOutOthers: () => api.post('/profile/sessions/sign-out-others'),
  health: () => api.get<SystemHealth>('/admin/health'),
  myActivity: (page: number) => api.get<Paged<Activity>>(`/profile/activity${query({ page })}`),

  // Admin
  stats: () => api.get<AdminStats>('/admin/stats'),
  users: (p: { search?: string; role?: string; status?: string; page: number }) =>
    api.get<Paged<Profile>>(`/admin/users${query(p)}`),
  user: (id: number) => api.get<{ profile: Profile; recentActivity: Activity[] }>(`/admin/users/${id}`),
  createLecturer: (body: {
    fullName: string
    email: string
    lecturerNumber: string
    department: string
    qualification: string
    temporaryPassword: string
  }) => api.post<Profile>('/admin/lecturers', body),
  pendingLecturers: () => api.get<Profile[]>('/admin/lecturers/pending'),
  reviewLecturer: (id: number, approve: boolean, reason?: string) =>
    api.post<Profile>(`/admin/lecturers/${id}/${approve ? 'approve' : 'reject'}`, { reason }),
  changeStatus: (id: number, status: AccountStatus, reason?: string) =>
    api.post<Profile>(`/admin/users/${id}/status`, { status, reason }),
  activity: (p: { userId?: number; type?: string; page: number }) =>
    api.get<Paged<Activity>>(`/admin/activity${query(p)}`),
}
