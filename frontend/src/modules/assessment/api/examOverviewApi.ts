import { api, query } from '../../../lib/api'
import type { Exam } from './examsApi'

/** The dashboard buckets follow exam status and time phase, never attempt status. */
export type ExamCategory = 'ALL' | 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'DRAFTS'

/** Counts are based on saved M3 attempts, results and active course enrolments. */
export interface ExamOverviewItem extends Exam {
  submittedStudentCount: number
  eligibleStudentCount: number
  pendingMarkingAttemptCount: number
  unreleasedResultCount: number
  releasedResultCount: number
}

export interface ExamOverviewPage {
  items: ExamOverviewItem[]
  total: number
  page: number
  pageSize: number
  summary: {
    scheduled: number
    completed: number
    drafts: number
    completedAwaitingReview: number
    nextScheduledTitle?: string | null
    nextScheduledAt?: string | null
  }
}

/** Calls for the lecturer's searchable, filtered and paged exam overview. */
export const examOverviewApi = {
  list: (filters: {
    search?: string
    courseId?: number
    category: ExamCategory
    status?: Exam['status']
    page: number
    pageSize: number
  }) => api.get<ExamOverviewPage>(`/lecturer/exams/overview${query(filters)}`),
}
