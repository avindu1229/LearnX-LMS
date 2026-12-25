import { api } from '../../../lib/api'

/** Where a mark comes from. A paper is a mid-term, a final or a mock exam. */
export type MarkKind = 'QUIZ' | 'PAPER' | 'PRACTICE' | 'QUESTION_BANK' | 'CHALLENGE'

/** One mark of the student. */
export interface Mark {
  kind: MarkKind
  title: string
  courseId: number
  courseTitle: string
  percentage: number
  date: string
}

/** An exam that is finished, but the lecturer has not released the mark yet. */
export interface WaitingExam {
  attemptId: number
  title: string
  kind: 'QUIZ' | 'PAPER'
  submittedAt: string
}

/** All marks of the student, the oldest first, and the exams that still wait for a mark. */
export interface MyMarks {
  marks: Mark[]
  waiting: WaitingExam[]
}

/** Call for the marks of the student. */
export const marksApi = {
  mine: () => api.get<MyMarks>('/me/marks'),
}
