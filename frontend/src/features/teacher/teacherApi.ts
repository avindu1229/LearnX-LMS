import { http } from '../../shared/http.ts'

export interface TeacherCourse { id: number; title: string; subject: string; level: string; status: string; price: number; students: number; pendingRequests: number }
export interface TeacherStudent { id: number; fullName: string; email: string; courses: string; enrolledSince: string }
export interface EnrolmentRequest { id: number; studentName: string; studentEmail: string; courseId: number; courseTitle: string; requestedAt: string }
export interface TeacherDashboardData {
  totalCourses: number
  totalStudents: number
  pendingEnrolments: number
  courses: TeacherCourse[]
  recentActivities: { text: string; at: string }[]
}

export const teacherApi = {
  dashboard: () => http<TeacherDashboardData>('/teacher/dashboard'),
  courses: () => http<TeacherCourse[]>('/teacher/courses'),
  students: () => http<TeacherStudent[]>('/teacher/students'),
  requests: () => http<EnrolmentRequest[]>('/teacher/enrolment-requests'),
  decide: (id: number, decision: 'approve' | 'reject') => http<void>(`/teacher/enrolment-requests/${id}/${decision}`, 'POST'),
}
