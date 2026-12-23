import { api, query } from '../../../lib/api'
import type { CourseInput, CourseSummary } from './coursesApi'
import type { PackageKind } from './packagesApi'
import type { Paged, PersonRef } from './sharedTypes'

/** One student in the course's student list. */
export interface CourseStudent {
  studentId: number
  fullName: string
  studentNumber: string
  status: string
  source: string
  /** true: the whole course. false: only the opened months. */
  fullAccess: boolean
  monthCount: number
  enrolledAt: string
}

/** The numbers at the top of the admin's courses page, and the courses that need a look. */
export interface CourseOverview {
  totals: { published: number; draft: number; hidden: number; learners: number }
  needsLook: {
    courseId: number
    title: string
    lecturerName: string
    emptyTopics: number
    studentCount: number
  }[]
}

/** What the admin can search for. */
export type CourseSearch = {
  search?: string
  status?: string
  subjectId?: number
  page: number
  pageSize?: number
}

/** The lecturer an admin puts into a course, with the first classes. */
export type AssignInput = {
  subjectId: number
  lecturerId: number
  grade: number | null
  classes: PackageKind[]
}

/** Calls for all courses and the students in them (admin). */
export const courseAdminApi = {
  adminCourses: (p: CourseSearch) => api.get<Paged<CourseSummary>>(`/admin/courses${query(p)}`),
  overview: () => api.get<CourseOverview>('/admin/courses/overview'),
  lecturerOptions: () => api.get<PersonRef[]>('/admin/lecturer-options'),
  assign: (input: AssignInput) => api.post<CourseSummary>('/admin/courses', input),
  update: (id: number, input: CourseInput) => api.put<CourseSummary>(`/admin/courses/${id}`, input),
  remove: (id: number) => api.delete(`/admin/courses/${id}`),
  hide: (id: number, reason: string) => api.post(`/admin/courses/${id}/hide`, { reason }),
  show: (id: number) => api.post(`/admin/courses/${id}/show`),
  students: (id: number, p: { search?: string; page: number }) =>
    api.get<Paged<CourseStudent>>(`/courses/${id}/students${query(p)}`),
  enroll: (studentId: number, courseId: number) => api.post('/admin/enrollments', { studentId, courseId }),
  unenroll: (studentId: number, courseId: number) =>
    api.delete(`/admin/enrollments/${studentId}/${courseId}`),
}
