import { api } from '../../../lib/api'
import type { PersonRef } from './sharedTypes'

/** A subject, for example Science. */
export interface Subject {
  id: number
  name: string
  description?: string | null
  courseCount: number
}

/** A course in a list. */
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
  priceLkr: number
  /** Why an admin has hidden this course. Empty when it is not hidden. */
  hiddenReason?: string | null
}

/** One topic of a course. */
export interface Topic {
  id: number
  courseId: number
  name: string
  description?: string | null
  /** The package and the month of the topic. Empty means every student of the course can open it. */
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

/** What a lecturer fills in for a course. */
export interface CourseInput {
  subjectId: number
  courseCode: string
  title: string
  description?: string
  grade: number | null
  semester?: string
  academicYear?: string
  priceLkr: number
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
  course: (id: number) => api.get<CourseDetail>(`/courses/${id}`),
  create: (b: CourseInput) => api.post<CourseDetail>('/courses', b),
  update: (id: number, b: CourseInput) => api.put<CourseDetail>(`/courses/${id}`, b),
  setStatus: (id: number, status: string) => api.post<CourseDetail>(`/courses/${id}/status`, { status }),
  topics: (courseId: number) => api.get<Topic[]>(`/courses/${courseId}/topics`),
  createTopic: (courseId: number, b: TopicInput) => api.post<Topic>(`/courses/${courseId}/topics`, b),
  updateTopic: (id: number, b: TopicInput) => api.put<Topic>(`/topics/${id}`, b),
  reorderTopics: (courseId: number, topicIds: number[]) =>
    api.put(`/courses/${courseId}/topics/order`, { topicIds }),
  deleteTopic: (id: number) => api.delete(`/topics/${id}`),
}
