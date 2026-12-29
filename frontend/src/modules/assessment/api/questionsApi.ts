import { api, query } from '../../../lib/api'
import type { Difficulty, Lang, Paged, PersonRef } from '../../courses/api/sharedTypes'

/** The kinds of questions. */
export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER' | 'STRUCTURED' | 'ESSAY'

/** The kinds of questions with the names that people see. */
export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'MCQ', label: 'Multiple choice' },
  { value: 'TRUE_FALSE', label: 'True / false' },
  { value: 'FILL_BLANK', label: 'Fill the blank' },
  { value: 'SHORT_ANSWER', label: 'Short answer' },
  { value: 'STRUCTURED', label: 'Structured' },
  { value: 'ESSAY', label: 'Essay' },
]

/** The name of a question type. Example: MCQ becomes "Multiple choice". */
export const typeLabel = (t: string) => QUESTION_TYPES.find((x) => x.value === t)?.label ?? t

/** True when the computer can mark this type. */
export const isObjective = (t: string) => t === 'MCQ' || t === 'TRUE_FALSE' || t === 'FILL_BLANK'

/** What the lecturer fills in for a question. */
export interface QuestionInput {
  topicId: number
  type: QuestionType
  difficulty: Difficulty
  marks: number
  language: Lang
  text: string
  explanation?: string
  options?: { text: string; isCorrect: boolean }[]
  correctAnswer?: 'TRUE' | 'FALSE'
  acceptedAnswers?: string[]
  modelAnswer?: string
}

/** One question of the question bank. */
export interface Question extends Omit<QuestionInput, 'options'> {
  id: number
  courseId: number
  topicName: string
  options?: { id: number; text: string; isCorrect: boolean; orderNo: number }[] | null
  status: 'DRAFT' | 'APPROVED' | 'REJECTED' | 'ARCHIVED'
  source: 'MANUAL' | 'AI'
  version: number
  usedInExams: number
  createdBy: PersonRef
  createdAt: string
  updatedAt: string
  rejectReason?: string | null
}

/** Calls for the lecturer's question bank. */
export const questionsApi = {
  questions: (
    courseId: number,
    f: {
      topicId?: number
      type?: string
      difficulty?: string
      status?: string
      language?: string
      search?: string
      page?: number
    } = {},
  ) => api.get<Paged<Question>>(`/courses/${courseId}/questions${query({ ...f, pageSize: 20 })}`),
  createQuestion: (courseId: number, q: QuestionInput) =>
    api.post<Question>(`/courses/${courseId}/questions`, q),
  updateQuestion: (id: number, q: QuestionInput) => api.put<Question>(`/questions/${id}`, q),
  setQuestionStatus: (id: number, status: string, reason?: string) =>
    api.post<Question>(`/questions/${id}/status`, { status, reason }),
  bulkStatus: (courseId: number, questionIds: number[], status: string, reason?: string) =>
    api.post<{ updated: number }>(`/courses/${courseId}/questions/bulk-status`, {
      questionIds,
      status,
      reason,
    }),
  deleteQuestion: (id: number) => api.delete(`/questions/${id}`),
  aiGenerate: (
    courseId: number,
    body: {
      topicId: number
      type?: string
      difficulty: Difficulty
      count: number
      language: Lang
      focus?: string
    },
  ) =>
    api.post<{ questions: Question[]; rejected: number }>(`/courses/${courseId}/questions/ai-generate`, body),
}
