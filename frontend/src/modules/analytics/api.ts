import { demo } from './demoData'

/**
 * Module 4 API layer.
 *
 * DEMO MODE: every function below returns fake data from demoData.ts so the screens can be
 * built and shown before the backend exists. When the endpoints are ready, swap each body for
 * the real call, for example:
 *     student topics:  () => api.get<TopicStat[]>('/analytics/me/topics')
 * The screens do not change, because they only use these functions and types.
 */

export type TopicStatus = 'WEAK' | 'GOOD' | 'STRONG'
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW'

export interface TopicStat {
  topicId: number
  courseCode: string
  topicName: string
  language: 'EN' | 'SI' | 'TA'
  answered: number
  correct: number
  percent: number
  status: TopicStatus
}

export interface HistoryPoint { date: string; percent: number }
export interface TopicHistory { topicId: number; topicName: string; points: HistoryPoint[] }

export interface Recommendation {
  id: number
  topicId: number
  topicName: string
  courseCode: string
  priority: Priority
  message: string
  reason: string
}

export interface Readiness {
  score: number
  label: string
  nextAssessment: string
  assessmentDate: string
}

export interface ClassTopic {
  topicId: number
  topicName: string
  classAverage: number
  status: TopicStatus
  studentsStruggling: number
  studentsTotal: number
}
export interface CourseInsight { courseId: number; courseCode: string; title: string; topics: ClassTopic[] }

/** Ranges for WEAK / GOOD / STRONG. The server will own these; kept here only for the demo. */
export const STATUS_RANGES = { weakBelow: 50, strongFrom: 75 }

const later = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 250))

export const analyticsApi = {
  topics: () => later<TopicStat[]>(demo.topics),
  history: () => later<TopicHistory[]>(demo.history),
  recommendations: () => later<Recommendation[]>(demo.recommendations),
  studyNow: () => later<Recommendation | null>(demo.recommendations[0] ?? null),
  readiness: () => later<Readiness>(demo.readiness),
  insights: () => later<CourseInsight[]>(demo.insights),
}
