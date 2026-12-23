import { api, query } from '../../../lib/api'
import type { ExamType, Phase } from './examsApi'
import type { QuestionType } from './questionsApi'

/** One exam, as the student sees it. */
export interface StudentExam {
  id: number
  courseId: number
  courseTitle: string
  title: string
  examType: ExamType
  instructions?: string | null
  durationMinutes: number
  allowedAttempts: number
  startsAt?: string | null
  endsAt?: string | null
  status: string
  cancelReason?: string | null
  phase?: Phase | null
  questionCount: number
  totalMarks: number
  attemptsUsed: number
  activeAttemptId?: number | null
  canStart: boolean
  resultId?: number | null
}

/** One question in the exam room, with the student's answer. */
export interface AttemptQuestion {
  questionId: number
  orderNo: number
  type: QuestionType
  text: string
  marks: number
  options?: { id: number; text: string }[] | null
  answer?: { optionId?: number | null; text?: string | null } | null
  flagged: boolean
}

/** One try of a student at an exam. */
export interface Attempt {
  id: number
  examId: number
  examTitle: string
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED'
  startedAt: string
  expiresAt: string
  serverNow: string
  submittedAt?: string | null
  questions: AttemptQuestion[]
}

/** Calls for sitting an exam (student). */
export const takeExamApi = {
  studentExams: (phase?: Phase) => api.get<StudentExam[]>(`/me/exams${query({ phase })}`),
  studentExam: (id: number) => api.get<StudentExam>(`/me/exams/${id}`),
  start: (examId: number) => api.post<Attempt>(`/exams/${examId}/attempts`),
  attempt: (id: number) => api.get<Attempt>(`/attempts/${id}`),
  saveAnswer: (
    attemptId: number,
    questionId: number,
    body: { optionId?: number; text?: string; flagged?: boolean },
  ) => api.put<{ savedAt: string }>(`/attempts/${attemptId}/answers/${questionId}`, body),
  events: (attemptId: number, events: { type: string; questionId?: number; at: string }[]) =>
    api.post(`/attempts/${attemptId}/events`, { events }),
  submit: (attemptId: number) =>
    api.post<{ status: string; submittedAt: string }>(`/attempts/${attemptId}/submit`),
}
