import type { AccountStatus, Role } from '../../../app/types'
import { api, query } from '../../../lib/api'
import type { QualificationLevel } from '../shared/qualificationLevels'

/** A user with the student or lecturer details. */
export interface Profile {
  id: number
  fullName: string
  email: string
  phone?: string | null
  role: Role
  status: AccountStatus
  createdAt: string
  studentNumber?: string | null
  institution?: string | null
  preferredLanguage?: 'EN' | 'SI' | 'BI' | null
  lecturerNumber?: string | null
  department?: string | null
  qualification?: string | null
  qualificationLevel?: QualificationLevel | null
  workplace?: string | null
  yearsExperience?: number | null
  aboutTeaching?: string | null
  profileLink?: string | null
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | null
  /** Why the admin approved or rejected this lecturer. */
  reviewReason?: string | null
  isSuperAdmin: boolean
}

/** One line of the activity log. */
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

/** One page of a long list. */
export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** What the security part of the profile page shows. */
export interface SecuritySummary {
  lastSignInAt?: string | null
  lastSignInIp?: string | null
  failedSinceLastSignIn: number
  activeSessions: number
  passwordChangedAt?: string | null
}

/** One device where I am signed in. */
export interface SessionInfo {
  createdAt: string
  expiresAt: string
  ipAddress?: string | null
  device: string
  isCurrent: boolean
}

/** Calls for my own profile. */
export const profileApi = {
  profile: () => api.get<Profile>('/profile'),
  updateProfile: (body: {
    fullName: string
    phone?: string
    institution?: string
    department?: string
    qualification?: string
    preferredLanguage?: string
  }) => api.put<Profile>('/profile', body),
  securitySummary: () => api.get<SecuritySummary>('/profile/security-summary'),
  sessions: () => api.get<SessionInfo[]>('/profile/sessions'),
  signOutOthers: () => api.post('/profile/sessions/sign-out-others'),
  myActivity: (page: number) => api.get<Paged<Activity>>(`/profile/activity${query({ page })}`),
}
