import { api } from '../../../lib/api'

/** One online class. `joinLink` is empty when the student does not have its month. */
export interface LiveClass {
  id: number
  courseId: number
  courseTitle: string
  title: string
  startsAt: string
  minutes: number
  packageId?: number | null
  packageName?: string | null
  period?: string | null
  isOpen: boolean
  /** The class has ended. */
  isOver: boolean
  joinLink?: string | null
}

/** What the lecturer fills in. Without a package, every student of the course can join. */
export interface LiveClassInput {
  title: string
  startsAt: string
  minutes: number
  joinLink: string
  packageId: number | null
}

/** Calls for live classes. */
export const liveClassesApi = {
  ofCourse: (courseId: number) => api.get<LiveClass[]>(`/courses/${courseId}/live-classes`),
  mine: () => api.get<LiveClass[]>('/me/live-classes'),
  create: (courseId: number, input: LiveClassInput) =>
    api.post<LiveClass>(`/courses/${courseId}/live-classes`, input),
  update: (id: number, input: LiveClassInput) => api.put<LiveClass>(`/live-classes/${id}`, input),
  remove: (id: number) => api.delete(`/live-classes/${id}`),
}
