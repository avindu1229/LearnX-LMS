import { api, query } from '../../lib/api'
import type { Difficulty, Lang, Paged, PersonRef } from '../courses/api'

/** Module 3 types (API_CONTRACT.md §8.1). */
export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER' | 'STRUCTURED' | 'ESSAY'
export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'MCQ', label: 'Multiple choice' },
  { value: 'TRUE_FALSE', label: 'True / false' },
  { value: 'FILL_BLANK', label: 'Fill the blank' },
  { value: 'SHORT_ANSWER', label: 'Short answer' },
  { value: 'STRUCTURED', label: 'Structured' },
  { value: 'ESSAY', label: 'Essay' },
]
export const typeLabel = (t: string) => QUESTION_TYPES.find((x) => x.value === t)?.label ?? t
export const isObjective = (t: string) => t === 'MCQ' || t === 'TRUE_FALSE' || t === 'FILL_BLANK'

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
export type ExamType = 'QUIZ' | 'MIDTERM' | 'FINAL' | 'MOCK'
export type Phase = 'UPCOMING' | 'OPEN' | 'CLOSED'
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
export interface ExamQuestion {
  questionId: number
  orderNo: number
  marks: number
  type: QuestionType
  difficulty: Difficulty
  topicName: string
  text: string
}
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
export interface ResultDetail extends Omit<ResultSummary, 'courseId'> {
  objectiveCorrect: number
  objectiveIncorrect: number
  feedback?: string | null
  questions: {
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
  }[]
}
export interface StudentRef {
  id: number
  fullName: string
  studentNumber?: string | null
}
export interface AttemptRow {
  attemptId: number
  student: StudentRef
  status: string
  startedAt: string
  submittedAt?: string | null
  autoScore: number
  pendingManual: number
  resultId?: number | null
  resultStatus?: string | null
  score?: number | null
  integrityLevel: 'NORMAL' | 'REVIEW_RECOMMENDED'
}
export interface MarkingView {
  attempt: {
    id: number
    examId: number
    examTitle: string
    status: string
    startedAt: string
    submittedAt?: string | null
  }
  student: StudentRef
  result?: { id: number; score: number; totalMarks: number; percentage: number; status: string } | null
  answers: {
    questionId: number
    orderNo: number
    type: QuestionType
    text: string
    topicName: string
    maxMarks: number
    modelAnswer?: string | null
    correctAnswer?: string | null
    studentAnswer?: string | null
    autoMarks?: number | null
    marksAwarded?: number | null
    feedback?: string | null
    needsMarking: boolean
  }[]
  overallFeedback?: string | null
}
export interface ExamResults {
  stats: { submitted: number; average: number; highest: number; lowest: number; passRate?: number | null }
  results: {
    resultId: number
    attemptId: number
    student: StudentRef
    score: number
    percentage: number
    status: string
    pendingManual: number
  }[]
}
export interface IntegrityRow {
  attemptId: number
  student: StudentRef
  focusLosses: number
  answerChanges: number
  fastAnswers: number
  longPauses: number
  level: string
  reasons: string[]
}

export const examsApi = {
  // Question bank (lecturer)
  questions: (
    courseId: number,
    f: {
      topicId?: number
      type?: string
      difficulty?: string
      status?: string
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

  // Exams (lecturer)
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

  // Marking (lecturer)
  attempts: (examId: number) => api.get<AttemptRow[]>(`/exams/${examId}/attempts`),
  marking: (attemptId: number) => api.get<MarkingView>(`/attempts/${attemptId}/marking`),
  saveMarks: (
    attemptId: number,
    marks: { questionId: number; marksAwarded: number; feedback?: string }[],
    overallFeedback?: string,
  ) =>
    api.put<{ resultId: number; score: number; totalMarks: number; status: string }>(
      `/attempts/${attemptId}/marks`,
      { marks, overallFeedback },
    ),
  results: (examId: number) => api.get<ExamResults>(`/exams/${examId}/results`),
  verify: (examId: number) =>
    api.post<{ verified: number; skipped: number }>(`/exams/${examId}/results/verify`, {}),
  release: (examId: number) => api.post<{ released: number }>(`/exams/${examId}/results/release`, {}),
  integrity: (examId: number) => api.get<IntegrityRow[]>(`/exams/${examId}/integrity`),

  markingQueue: () =>
    api.get<
      {
        examId: number
        title: string
        courseTitle: string
        toMark: number
        unreleased: number
        submitted: number
      }[]
    >('/lecturer/marking-queue'),

  // Student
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
  myResults: () => api.get<ResultSummary[]>('/me/results'),
  myResult: (id: number) => api.get<ResultDetail>(`/me/results/${id}`),
}

/** "In 2 h 5 min" / "5 min ago" style text for exam times. */
export function relTime(iso?: string | null): string {
  if (!iso) return ''
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  const abs = Math.abs(mins)
  const text =
    abs < 60
      ? `${abs} min`
      : abs < 1440
        ? `${Math.floor(abs / 60)} h ${abs % 60} min`
        : `${Math.round(abs / 1440)} days`
  return mins >= 0 ? `in ${text}` : `${text} ago`
}

/** Value for <input type="datetime-local"> from a Date, in the browser's time zone. */
export const toLocalInput = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
