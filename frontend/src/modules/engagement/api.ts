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

export interface BadgeItem {
  code: string
  name: string
  description: string
  icon: string
  xpReward: number
  criteriaType: string
  criteriaValue: number
  earned: boolean
  earnedAt: string | null
}

export interface XpTransaction {
  id: number
  amount: number
  reason: string
  source: string
  createdAt: string
}

export interface GamificationSummary {
  xp: number
  level: number
  levelStartXp: number
  nextLevelXp: number
  currentStreak: number
  longestStreak: number
  lastActivityDate: string | null
  checkedInToday: boolean
  badges: BadgeItem[]
  recentActivity: XpTransaction[]
}

export interface CheckInResult {
  alreadyCheckedIn: boolean
  xpEarned: number
  newlyEarnedBadges: BadgeItem[]
  summary: GamificationSummary
}

export interface LeaderboardEntry {
  rank: number
  userId: number
  fullName: string
  xp: number
  level: number
  currentStreak: number
  isCurrentUser: boolean
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[]
  currentUser: LeaderboardEntry | null
}

export const gamificationApi = {
  me: () => api.get<GamificationSummary>('/gamification/me'),
  checkIn: () => api.post<CheckInResult>('/gamification/check-in'),
  leaderboard: (limit = 20) => api.get<LeaderboardResponse>(`/gamification/leaderboard?limit=${limit}`),
}

export interface BankInstructions {
  bankName: string
  accountName: string
  accountNumber: string
  branch: string
  referenceFormat: string
  notes: string
}

export interface CatalogCourse {
  id: number
  courseCode: string
  title: string
  description: string | null
  subjectName: string
  lecturerName: string
  semester: string | null
  academicYear: string | null
  priceLkr: number
  status: string
  enrollmentId: number | null
  enrollmentStatus: string | null
}

export interface StudentEnrollment {
  id: number
  courseId: number
  courseCode: string
  title: string
  subjectName: string
  lecturerName: string
  priceLkr: number
  status: string
  enrolledAt: string
  latestPaymentId: number | null
  latestPaymentStatus: string | null
}

export interface PaymentCourseItem {
  enrollmentId: number
  courseId: number
  courseCode: string
  title: string
  amountLkr: number
}

export interface PaymentSubmission {
  id: number
  studentId: number
  studentName: string
  studentEmail: string
  totalAmountLkr: number
  paymentReference: string | null
  slipFileName: string
  slipContentType: string
  slipSizeBytes: number
  status: string
  verificationNotes: string | null
  rejectionReason: string | null
  reviewedByName: string | null
  reviewedAt: string | null
  resubmittedFromId: number | null
  createdAt: string
  courses: PaymentCourseItem[]
}

export interface AdminCourse {
  id: number
  courseCode: string
  title: string
  subjectName: string
  lecturerName: string
  priceLkr: number
  status: string
  activeEnrollments: number
}

export interface AdminEnrollment {
  id: number
  studentId: number
  studentName: string
  studentEmail: string
  courseId: number
  courseCode: string
  courseTitle: string
  status: string
  enrolledAt: string
}

export const registrationApi = {
  catalog: (search = '') => api.get<CatalogCourse[]>(`/registration/catalog${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  instructions: () => api.get<BankInstructions>('/registration/instructions'),
  enrollments: () => api.get<StudentEnrollment[]>('/registration/enrollments'),
  checkout: (form: FormData) => api.upload<{ paymentId: number; totalAmountLkr: number; status: string }>('/registration/checkout', form),
  resubmit: (paymentId: number, form: FormData) =>
    api.upload<{ paymentId: number; status: string }>(`/registration/payments/${paymentId}/resubmit`, form),
}

export const paymentsApi = {
  mine: () => api.get<PaymentSubmission[]>('/payments/mine'),
  list: (status = '') => api.get<PaymentSubmission[]>(`/payments${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  approve: (id: number, verificationNotes?: string) => api.post(`/payments/${id}/approve`, { verificationNotes }),
  reject: (id: number, reason: string, verificationNotes?: string) =>
    api.post(`/payments/${id}/reject`, { reason, verificationNotes }),
  slipUrl: (id: number) => `/api/payments/${id}/slip`,
}

export const adminRegistrationApi = {
  courses: () => api.get<AdminCourse[]>('/engagement/admin/courses'),
  updateCourseStatus: (courseId: number, status: string) =>
    api.post(`/engagement/admin/courses/${courseId}/status`, { status }),
  enrollments: (status = '') =>
    api.get<AdminEnrollment[]>(`/engagement/admin/enrollments${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  updateEnrollmentStatus: (enrollmentId: number, status: string) =>
    api.post(`/engagement/admin/enrollments/${enrollmentId}/status`, { status }),
}

export interface AnnouncementItem {
  id: number
  courseId: number | null
  courseCode: string | null
  courseTitle: string | null
  authorId: number
  authorName: string
  title: string
  message: string
  createdAt: string
}

export const announcementsApi = {
  list: () => api.get<AnnouncementItem[]>('/announcements'),
  create: (body: { courseId?: number | null; title: string; message: string }) =>
    api.post<{ id: number; recipientCount: number }>('/announcements', body),
  delete: (id: number) => api.delete(`/announcements/${id}`),
}
