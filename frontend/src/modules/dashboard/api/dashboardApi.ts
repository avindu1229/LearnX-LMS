import { api } from '../../../lib/api'

/** One line of the "Today" list. */
export type TimelineItem = {
  at: string | null
  title: string
  meta: string
  kind: 'class' | 'exam' | 'ai' | 'task'
  state: 'done' | 'now' | 'later'
  link: string
}

/** How much is done, and how much the student should do. */
type Goal = { done: number; target: number }

/** All numbers on the student dashboard. */
export interface StudentDashboard {
  level: { level: number; xp: number; current: number; target: number }
  streak: { current: number; longest: number }
  week: { day: string; date: string; done: boolean; today: boolean }[]
  kpis: {
    courses: number
    activitiesThisWeek: number
    activitySpark: number[]
    averageScore: number | null
    scoreSpark: number[]
  }
  weeklyGoal: { lessons: Goal; practice: Goal; flashcards: Goal; studyDays: Goal }
  today: TimelineItem[]
  heatmap: { weeks: number[][]; total: number; longestStreak: number }
}

/** All numbers on the lecturer dashboard. */
export interface LecturerDashboard {
  kpis: {
    courses: number
    activeStudents: number
    newStudentsWeek: number
    answersToMark: number
    resultsToRelease: number
    classAverage: number | null
  }
  hero: { markedPercent: number; examsToday: number; draftQuestions: number }
  today: TimelineItem[]
  activity: { weeks: number[][]; total: number; activeStudentsWeek: number }
}

/** All numbers on the admin dashboard. */
export interface AdminDashboard {
  attention: { label: string; count: number; to: string; tone: 'amber' | 'blue' | 'red' | 'violet' }[]
  signIns: { day: string; students: number; lecturers: number; admins: number }[]
  live: { kind: 'join' | 'exam' | 'upload' | 'badge' | 'payment'; who: string; what: string; at: string }[]
  health: {
    database: string
    databaseLatencyMs: number
    activeSessions: number
    uptimeHours: number
    aiConfigured: boolean
    aiCallsToday: number
    aiFailuresToday: number
    emailConfigured: boolean
  }
}

/** A material that the student started but did not finish. */
export interface ContinueItem {
  materialId: number
  title: string
  kind: string
  courseId: number
  courseTitle: string
  topicName: string
  lastOpenedAt: string
  progress: number
}

/** The last answers from the server, kept for a few seconds. */
const cache = new Map<string, { at: number; promise: Promise<unknown> }>()

/** Many cards need the same data, so they share one request for 5 seconds. */
function shared<T>(path: string): Promise<T> {
  const hit = cache.get(path)
  if (hit && Date.now() - hit.at < 5000) return hit.promise as Promise<T>
  const promise = api.get<T>(path)
  cache.set(path, { at: Date.now(), promise })
  promise.catch(() => cache.delete(path))
  return promise
}

/** Calls for the dashboards: one per role (backend: Modules/Dashboard). */
export const dashboardApi = {
  student: () => shared<StudentDashboard>('/dashboard/student'),
  lecturer: () => shared<LecturerDashboard>('/dashboard/lecturer'),
  admin: () => shared<AdminDashboard>('/dashboard/admin'),
  continueLearning: () => api.get<ContinueItem[]>('/me/learning/continue'),
}
