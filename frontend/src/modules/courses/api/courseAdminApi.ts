import { api, query } from '../../../lib/api'
import type { CourseSummary } from './coursesApi'
import type { Paged, PersonRef } from './sharedTypes'

/** One student in the course's student list. */
export interface CourseStudent {
  studentId: number
  fullName: string
  studentNumber: string
  status: string
  source: string
  enrolledAt: string
}

/** Calls for all courses and the students in them (admin). */
export const courseAdminApi = {
  adminCourses: (p: { search?: string; status?: string; page: number }) =>
    api.get<Paged<CourseSummary>>(`/admin/courses${query(p)}`),
  lecturerOptions: () => api.get<PersonRef[]>('/admin/lecturer-options'),
  students: (id: number, p: { search?: string; page: number }) =>
    api.get<Paged<CourseStudent>>(`/courses/${id}/students${query(p)}`),
  enroll: (studentId: number, courseId: number) => api.post('/admin/enrollments', { studentId, courseId }),
  unenroll: (studentId: number, courseId: number) =>
    api.delete(`/admin/enrollments/${studentId}/${courseId}`),
}
