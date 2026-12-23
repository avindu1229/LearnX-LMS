import { api } from '../../../lib/api'
import type { PersonRef } from './sharedTypes'

/** What people see as a course, for example Physics. In the code and the database it is a subject. */
export interface Subject {
  id: number
  name: string
  description?: string | null
  courseCount: number
  lecturerCount: number
  studentCount: number
}

/** One lecturer's place in a course: this lecturer, for this subject and grade. */
export interface CourseSummary {
  id: number
  courseCode: string
  title: string
  subject: { id: number; name: string }
  lecturer: PersonRef
  /** 1 to 13. Empty means the course is for every grade. */
  grade?: number | null
  semester?: string | null
  academicYear?: string | null
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  topicCount: number
  studentCount: number
  /** Why an admin has hidden this course. Empty when it is not hidden. */
  hiddenReason?: string | null
}

/** One topic of a course. */
export interface Topic {
  id: number
  courseId: number
  name: string
  description?: string | null
  /** The class and the month of the topic. Empty means every student of the course can open it. */
  packageId?: number | null
  packageName?: string | null
  period?: string | null
  /** false when this student does not have the month yet. */
  isOpen: boolean
  orderNo: number
  materialCount: number
}

/** Everything the course page needs. */
export interface CourseDetail extends CourseSummary {
  description?: string | null
  topics: Topic[]
  isOwner: boolean
  enrollmentStatus?: string | null
  createdAt: string
  updatedAt: string
}

/** What an admin can change. */
export interface CourseInput {
  courseCode: string
  title: string
  description?: string
  grade: number | null
  semester?: string
  academicYear?: string
}

/** What a lecturer fills in for a topic. */
export interface TopicInput {
  name: string
  description?: string
  packageId: number | null
  period: string | null
}

/** Calls for subjects, courses and topics. */
export const coursesApi = {
  subjects: () => api.get<Subject[]>('/subjects'),
  createSubject: (b: { name: string; description?: string }) => api.post<Subject>('/admin/subjects', b),
  updateSubject: (id: number, b: { name: string; description?: string }) =>
    api.put<Subject>(`/admin/subjects/${id}`, b),
  deleteSubject: (id: number) => api.delete(`/admin/subjects/${id}`),
  mine: () => api.get<CourseSummary[]>('/courses/mine'),
  /** The archived courses of a lecturer. */
  archived: () => api.get<CourseSummary[]>('/courses/mine/archived'),
  course: (id: number) => api.get<CourseDetail>(`/courses/${id}`),
  setStatus: (id: number, status: string) => api.post<CourseDetail>(`/courses/${id}/status`, { status }),
  topics: (courseId: number) => api.get<Topic[]>(`/courses/${courseId}/topics`),
  createTopic: (courseId: number, b: TopicInput) => api.post<Topic>(`/courses/${courseId}/topics`, b),
  updateTopic: (id: number, b: TopicInput) => api.put<Topic>(`/topics/${id}`, b),
  reorderTopics: (courseId: number, topicIds: number[]) =>
    api.put(`/courses/${courseId}/topics/order`, { topicIds }),
  deleteTopic: (id: number) => api.delete(`/topics/${id}`),
}
