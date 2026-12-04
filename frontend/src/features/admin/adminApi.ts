import { http } from '../../shared/http.ts'

export interface AdminStats {
  totalStudents: number
  totalTeachers: number
  totalCourses: number
  pendingTeacherApprovals: number
  monthlyRevenue: number
  totalEnrolments: number
  revenueByMonth: { month: string; amount: number }[]
  recentActivities: { kind: string; text: string; at: string }[]
  users: { students: number; activeTeachers: number; pendingTeachers: number; rejectedTeachers: number; admins: number }
}
export interface StudentRow { id: number; fullName: string; email: string; phone: string | null; joinedAt: string; enrolments: number }
export interface TeacherRow { id: number; fullName: string; email: string; status: string; subject: string | null; qualification: string | null; joinedAt: string; courses: number }
export interface ApprovalRow {
  id: number; teacherId: number; fullName: string; email: string; subject: string | null; qualification: string | null
  status: string; requestedAt: string; reviewedAt: string | null; reviewedBy: string | null; reviewNote: string | null
}
export type ApprovalFilter = 'pending' | 'approved' | 'rejected' | 'all'

export const adminApi = {
  stats: () => http<AdminStats>('/admin/stats'),
  students: () => http<StudentRow[]>('/admin/students'),
  teachers: () => http<TeacherRow[]>('/admin/teachers'),
  approvals: (status: ApprovalFilter) => http<ApprovalRow[]>(`/admin/teacher-approvals?status=${status}`),
  review: (id: number, decision: 'approve' | 'reject') => http<void>(`/admin/teacher-approvals/${id}/${decision}`, 'POST', {}),
}
