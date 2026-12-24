import { api, query } from '../../../lib/api'
import type { Difficulty, Lang, Paged } from './sharedTypes'

/** One practice question. */
export interface PracticeQuestion {
  id: number
  type: 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER'
  text: string
  options?: { id: number; text: string }[] | null
  studentAnswer?: string | null
  isCorrect?: boolean | null
  correctAnswer?: string | null
  explanation?: string | null
}

/** A set of practice questions. */
export interface PracticeSet {
  id: number
  courseId: number
  topicId: number
  topicName: string
  questionType: string
  difficulty: Difficulty
  language: Lang
  questions: PracticeQuestion[]
  checked: boolean
  score?: number | null
  total: number
  createdAt: string
}

/** If one answer was right, with the correct answer. */
export interface PracticeQuestionResult {
  questionId: number
  isCorrect: boolean | null
  correctAnswer: string
  explanation?: string | null
}

/** How the student did in a practice set. */
export interface PracticeResult {
  score: number
  total: number
  results: PracticeQuestionResult[]
}

/** Calls for AI practice questions. */
export const practiceApi = {
  createPractice: (b: {
    courseId: number
    topicId: number
    questionType: string
    difficulty: Difficulty
    count: number
    language: Lang
  }) => api.post<PracticeSet>('/ai/practice', b),
  practiceList: (courseId?: number) => api.get<Paged<PracticeSet>>(`/ai/practice${query({ courseId })}`),
  practice: (id: number) => api.get<PracticeSet>(`/ai/practice/${id}`),
  checkPractice: (id: number, answers: { questionId: number; optionId?: number; text?: string }[]) =>
    api.post<PracticeResult>(`/ai/practice/${id}/check`, { answers }),
}
