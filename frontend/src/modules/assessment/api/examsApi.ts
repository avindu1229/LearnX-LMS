import { api, query } from '../../../lib/api'
import type { Difficulty } from '../../courses/api/sharedTypes'
import type { QuestionType } from './questionsApi'

/** The kinds of exams. */
export type ExamType = 'QUIZ' | 'MIDTERM' | 'FINAL' | 'MOCK'

/** Where the exam is in time: not open yet, open now, or closed. */
export type Phase = 'UPCOMING' | 'OPEN' | 'CLOSED'

/** What the lecturer fills in for an exam. */
export interface ExamInput {
  title: string
  description?: string
  instructions?: string
  examType: ExamType
  durationMinutes: number
  allowedAttempts: number
  shuffleQuestions: boolean
  shuffleOptions: boolean
  passPercentage?: number | null
}

/** One exam, as the lecturer sees it. */
export interface Exam extends ExamInput {
  id: number
  courseId: number
  courseTitle: string
  status: 'DRAFT' | 'SCHEDULED' | 'CANCELLED' | 'ARCHIVED'
  phase?: Phase | null
  startsAt?: string | null
  endsAt?: string | null
  questionCount: number
  totalMarks: number
  topicIds: number[]
  createdAt: string
  cancelReason?: string | null
}

/** One question inside an exam. */
export interface ExamQuestion {
  questionId: number
  orderNo: number
  marks: number
  type: QuestionType
  difficulty: Difficulty
  topicName: string
  text: string
}

/** Calls for building and scheduling exams (lecturer). */
export const examsApi = {
  myExams: (status?: string) => api.get<Exam[]>(`/lecturer/exams${query({ status })}`),
  createExam: (courseId: number, e: ExamInput) => api.post<Exam>(`/courses/${courseId}/exams`, e),
  exam: (id: number) => api.get<{ exam: Exam; questions: ExamQuestion[] }>(`/exams/${id}`),
  updateExam: (id: number, e: ExamInput) => api.put<Exam>(`/exams/${id}`, e),
  setExamQuestions: (id: number, questions: { questionId: number; marks?: number }[]) =>
    api.put<Exam>(`/exams/${id}/questions`, { questions }),
  suggest: (
    id: number,
    body: { count: number; distribution: Record<Difficulty, number>; topicIds?: number[] },
  ) =>
    api.post<{
      questions: {
        id: number
        topicName: string
        type: QuestionType
        difficulty: Difficulty
        marks: number
        text: string
      }[]
      shortBy: Record<Difficulty, number>
    }>(`/exams/${id}/questions/suggest`, body),
  schedule: (id: number, startsAt: string, endsAt: string) =>
    api.post<Exam>(`/exams/${id}/schedule`, { startsAt, endsAt }),
  unschedule: (id: number) => api.post<Exam>(`/exams/${id}/unschedule`),
  cancel: (id: number, reason: string) => api.post<Exam>(`/exams/${id}/cancel`, { reason }),
  deleteExam: (id: number) => api.delete(`/exams/${id}`),
}
