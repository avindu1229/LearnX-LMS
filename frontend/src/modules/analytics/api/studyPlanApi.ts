import { api } from '../../../lib/api'
import type { Priority, TopicPerformance } from './progressApi'

/** One task of the study plan. */
export interface StudyTask {
  id: number
  date: string
  topicId?: number | null
  topicName?: string | null
  activity: string
  activityType: string
  durationMinutes: number
  priority: Priority
  status: 'TODO' | 'DONE' | 'SKIPPED'
  link?: string | null
}

/** A study plan with a task list for every day. */
export interface StudyPlan {
  id: number
  courseId?: number | null
  courseTitle?: string | null
  examId?: number | null
  startDate: string
  endDate: string
  minutesPerDay: number
  status: string
  summary: string
  aiWorded: boolean
  items: StudyTask[]
}

/** How ready the student is for one exam. */
export interface Readiness {
  examId: number
  examTitle: string
  startsAt: string
  readiness: number
  level: 'NOT_READY' | 'ALMOST_READY' | 'READY'
  components: {
    topicPerformance?: number | null
    recentPerformance?: number | null
    practicePerformance?: number | null
    weakTopicPenalty: number
  }
  topics: TopicPerformance[]
  advice: string[]
  calculatedAt: string
  note: string
}

/** An exam that comes soon. */
export interface UpcomingExam {
  id: number
  title: string
  courseTitle: string
  startsAt?: string | null
  phase?: string | null
  status: string
}

/** Calls for the study plan, exam readiness and the study assistant. */
export const studyPlanApi = {
  studyPlan: () => api.get<{ plan: StudyPlan | null }>('/me/study-plan'),
  createStudyPlan: (body: { courseId?: number; examId?: number; days: number; minutesPerDay: number }) =>
    api.post<StudyPlan>('/me/study-plan', { ...body, useAi: false }),
  setPlanItem: (id: number, status: 'TODO' | 'DONE' | 'SKIPPED') =>
    api.put<StudyPlan>(`/me/study-plan/items/${id}`, { status }),
  readiness: (examId: number) => api.get<Readiness>(`/me/exam-readiness/${examId}`),
  assistant: (question: string, courseId?: number) =>
    api.post<{ answer: string; basedOn: string[] }>('/me/assistant', { question, courseId }),
  upcomingExams: () => api.get<UpcomingExam[]>('/me/exams?phase=UPCOMING'),
}
