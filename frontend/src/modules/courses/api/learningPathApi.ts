import { api } from '../../../lib/api'

/** One stop on the learning path: a topic with my progress. */
export interface PathStop {
  topicId: number
  materialCount: number
  doneCount: number
  practiceCount: number
  /** My best practice score in percent, or null when I did not practise yet. */
  bestPractice: number | null
  flashcardSets: number
  stars: { read: boolean; practised: boolean; mastered: boolean }
}

/** How many materials I finished in one course. */
export interface CourseProgress {
  courseId: number
  materialCount: number
  doneCount: number
}

/** Calls for the learning path (students). */
export const learningPathApi = {
  path: (courseId: number) => api.get<PathStop[]>(`/courses/${courseId}/path`),
  progress: () => api.get<CourseProgress[]>('/me/courses/progress'),
}

/** A part of a total in percent. Nothing to do counts as 0%. */
export const percent = (done: number, total: number) => (total ? Math.round((100 * done) / total) : 0)
