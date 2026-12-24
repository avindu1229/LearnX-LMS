import { api, query } from '../../../lib/api'
import type { LearningResource } from '../../courses/api/sharedTypes'

/** How well a student knows a topic. */
export type TopicStatus = 'WEAK' | 'NEEDS_IMPROVEMENT' | 'GOOD' | 'STRONG'

/** How important a task is. */
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW'

/** If the marks go up or down. */
export type Trend = 'IMPROVING' | 'STABLE' | 'DECLINING' | 'NOT_ENOUGH_DATA'

/** How well the student knows one topic. */
export interface TopicPerformance {
  topicId: number
  topicName: string
  courseId: number
  courseTitle: string
  questionsAttempted: number
  questionsCorrect: number
  percentage: number
  status: TopicStatus
  change?: number | null
  lastAssessedAt?: string | null
}

/** The student's marks over time. */
export interface Performance {
  overallPercentage?: number | null
  assessmentCount: number
  trend: Trend
  change?: number | null
  history: {
    examId: number
    title: string
    examType: string
    courseId: number
    courseTitle: string
    percentage: number
    releasedAt: string
  }[]
  courses: { courseId: number; title: string; percentage: number; assessmentCount: number }[]
  note: string
}

/** One topic with its trend and study material. */
export interface TopicDetail {
  topicId: number
  topicName: string
  courseId: number
  performance?: TopicPerformance | null
  byDifficulty: { difficulty: string; attempted: number; correct: number }[]
  byType: { type: string; attempted: number; correct: number }[]
  history: { date: string; percentage: number }[]
  practice: { attempted: number; correct: number }
  recentMistakes: { questionId: number; text: string; examTitle: string; date: string }[]
  resources: LearningResource[]
  note: string
}

/** Something the student should study next. */
export interface Recommendation {
  id: number
  courseId: number
  topicId: number
  topicName: string
  type: string
  priority: Priority
  reason: string
  status: 'NEW' | 'DONE' | 'DISMISSED'
  resources: LearningResource[]
  createdAt: string
}

/** The one most useful thing to do now. */
export interface NextAction {
  courseId: number
  topicId: number
  topicName: string
  percentage?: number | null
  priority: Priority
  reasons: string[]
  steps: { kind: string; label: string; link: string }[]
}

/** Calls for the student's marks, topics and recommendations. */
export const progressApi = {
  performance: (courseId?: number) => api.get<Performance>(`/me/performance${query({ courseId })}`),
  topics: (courseId?: number) => api.get<TopicPerformance[]>(`/me/topics${query({ courseId })}`),
  topic: (topicId: number) => api.get<TopicDetail>(`/me/topics/${topicId}`),
  recommendations: () => api.get<Recommendation[]>('/me/recommendations'),
  setRecommendation: (id: number, status: 'DONE' | 'DISMISSED') =>
    api.post<Recommendation>(`/me/recommendations/${id}/status`, { status }),
  nextAction: () => api.get<{ action: NextAction | null }>('/me/next-action'),
}
