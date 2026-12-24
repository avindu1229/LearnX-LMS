import { api } from '../../../lib/api'
import type { QuestionType } from './questionsApi'

/** One result in the list "My results". */
export interface ResultSummary {
  id: number
  examId: number
  examTitle: string
  courseTitle: string
  courseId: number
  score: number
  totalMarks: number
  percentage: number
  passed?: boolean | null
  releasedAt: string
}

/** One question of a result, with my answer and the marks. */
export interface ResultQuestionInfo {
  questionId: number
  orderNo: number
  text: string
  type: QuestionType
  topicName: string
  yourAnswer?: string | null
  correctAnswer?: string | null
  explanation?: string | null
  marksAwarded: number
  maxMarks: number
  isCorrect?: boolean | null
  feedback?: string | null
}

/** One result with every question. */
export interface ResultDetail extends Omit<ResultSummary, 'courseId'> {
  objectiveCorrect: number
  objectiveIncorrect: number
  feedback?: string | null
  questions: ResultQuestionInfo[]
}

/** Calls for a student's own results. */
export const resultsApi = {
  myResults: () => api.get<ResultSummary[]>('/me/results'),
  myResult: (id: number) => api.get<ResultDetail>(`/me/results/${id}`),
}
