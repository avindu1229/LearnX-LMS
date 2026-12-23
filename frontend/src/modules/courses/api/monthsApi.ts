import { api } from '../../../lib/api'
import type { CourseSummary, Topic } from './coursesApi'
import type { LiveClass } from './liveClassesApi'
import type { Material } from './materialsApi'
import type { CoursePackage } from './packagesApi'

/** One month of a class, with the number of lessons in it. */
export interface Month {
  id: number
  packageId: number
  /** Like 2026-12. */
  period: string
  title?: string | null
  /** false when this student does not have the month. */
  isOpen: boolean
  topicNames: string[]
  tutes: number
  papers: number
  recordings: number
  drafts: number
  liveClasses: number
  nextLiveAt?: string | null
}

/** One class together with its course, for the class cards. */
export interface ClassWithCourse {
  class: CoursePackage
  course: CourseSummary
}

/** The page of one class. */
export interface ClassPageData extends ClassWithCourse {
  isOwner: boolean
  months: Month[]
}

/** The lessons of one month. Without a class and a month: the lessons for every student. */
export interface LessonsData {
  class: CoursePackage | null
  month: Month | null
  course: CourseSummary
  isOwner: boolean
  isOpen: boolean
  topics: Topic[]
  lessons: Material[]
  liveClasses: LiveClass[]
}

/** Calls for the classes, their months and the lessons of a month. */
export const monthsApi = {
  myClasses: () => api.get<ClassWithCourse[]>('/me/classes'),
  browse: () => api.get<ClassWithCourse[]>('/browse/classes'),
  classPage: (classId: number) => api.get<ClassPageData>(`/packages/${classId}`),
  lessons: (classId: number, period: string) => api.get<LessonsData>(`/packages/${classId}/months/${period}`),
  openLessons: (courseId: number) => api.get<LessonsData>(`/courses/${courseId}/open-lessons`),
  add: (classId: number, period: string, title: string) =>
    api.post<Month>(`/packages/${classId}/months`, { period, title }),
  rename: (id: number, title: string) => api.put<Month>(`/months/${id}`, { title }),
  remove: (id: number) => api.delete(`/months/${id}`),
}
