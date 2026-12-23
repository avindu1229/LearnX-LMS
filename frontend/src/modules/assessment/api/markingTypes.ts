import type { QuestionType } from './questionsApi'

/** The student that an attempt belongs to. */
export interface StudentRef {
  id: number
  fullName: string
  studentNumber?: string | null
}

/** One attempt in the lecturer's list. */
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

/** One answer that the lecturer marks. */
export interface MarkingAnswer {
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
}

/** Everything the marking page needs. */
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
  answers: MarkingAnswer[]
  overallFeedback?: string | null
}

/** All results of one exam with the class numbers. */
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

/** The warning signs of one attempt. */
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
