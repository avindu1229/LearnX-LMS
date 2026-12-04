import { http } from '../../shared/http.ts'

/** myStatus is null when the student has not asked to join the course. */
export interface StudentCourse {
  id: number; title: string; subject: string; level: string; description: string
  price: number; teacherName: string; myStatus: 'pending' | 'approved' | 'rejected' | null
}
export interface StudentDashboardData { enrolledCount: number; pendingCount: number; availableCount: number; enrolledCourses: StudentCourse[] }

export const studentApi = {
  dashboard: () => http<StudentDashboardData>('/student/dashboard'),
  courses: () => http<StudentCourse[]>('/student/courses'),
  enrol: (courseId: number) => http<{ message: string }>(`/student/courses/${courseId}/enrol`, 'POST'),
}
