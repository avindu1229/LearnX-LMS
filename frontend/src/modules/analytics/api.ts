import { api, query } from '../../lib/api'
import type { LearningResource } from '../courses/api'

/** Module 4 types (API_CONTRACT.md §9.1). Topic percentages are learning indicators, not official marks. */
export type TopicStatus = 'WEAK' | 'NEEDS_IMPROVEMENT' | 'GOOD' | 'STRONG'
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW'
export type Trend = 'IMPROVING' | 'STABLE' | 'DECLINING' | 'NOT_ENOUGH_DATA'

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
export interface NextAction {
  courseId: number
  topicId: number
  topicName: string
  percentage?: number | null
  priority: Priority
  reasons: string[]
  steps: { kind: string; label: string; link: string }[]
}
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
  items: {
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
  }[]
}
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
export interface ClassOverview {
  studentCount: number
  assessedCount: number
  classAverage?: number | null
  passRate?: number | null
  trend: { examId: number; title: string; date: string; average: number }[]
  strongestTopics: ClassTopic[]
  weakestTopics: ClassTopic[]
  distribution: { band: string; count: number }[]
}
export interface ClassTopic {
  topicId: number
  topicName: string
  classPercentage?: number | null
  status?: TopicStatus | null
  studentsWeak: number
  studentsAssessed: number
}
export interface Heatmap {
  topics: { id: number; name: string }[]
  students: {
    studentId: number
    fullName: string
    studentNumber?: string | null
    cells: { topicId: number; percentage?: number | null; status?: TopicStatus | null }[]
  }[]
}
export interface QuestionStat {
  questionId: number
  text: string
  topicName: string
  type: string
  difficulty: string
  attempts: number
  correctRate: number
  averageMarks: number
  flag?: 'TOO_HARD' | 'TOO_EASY' | null
}
export interface ClassStudent {
  studentId: number
  fullName: string
  studentNumber?: string | null
  overallPercentage?: number | null
  weakTopics: number
  trend: Trend
}
export interface StudentInsight {
  student: { id: number; fullName: string; studentNumber?: string | null }
  performance: {
    overallPercentage?: number | null
    assessmentCount: number
    trend: Trend
    change?: number | null
    history: { examId: number; title: string; percentage: number; releasedAt: string }[]
  }
  practice: { attempted: number; correct: number }
  topics: TopicPerformance[]
  recommendations: { id: number; topicName: string; type: string; priority: Priority; reason: string }[]
}
export interface LecturerCourseRow {
  courseId: number
  title: string
  students: number
  classAverage?: number | null
  strugglingStudents: number
  weakestTopic?: { topicId: number; name: string; classPercentage: number } | null
}
export interface UpcomingExam {
  id: number
  title: string
  courseTitle: string
  startsAt?: string | null
  phase?: string | null
  status: string
}

export const analyticsApi = {
  performance: (courseId?: number) => api.get<Performance>(`/me/performance${query({ courseId })}`),
  topics: (courseId?: number) => api.get<TopicPerformance[]>(`/me/topics${query({ courseId })}`),
  topic: (topicId: number) => api.get<TopicDetail>(`/me/topics/${topicId}`),
  recommendations: () => api.get<Recommendation[]>('/me/recommendations'),
  setRecommendation: (id: number, status: 'DONE' | 'DISMISSED') =>
    api.post<Recommendation>(`/me/recommendations/${id}/status`, { status }),
  nextAction: () => api.get<{ action: NextAction | null }>('/me/next-action'),
  studyPlan: () => api.get<{ plan: StudyPlan | null }>('/me/study-plan'),
  createStudyPlan: (body: { courseId?: number; examId?: number; days: number; minutesPerDay: number }) =>
    api.post<StudyPlan>('/me/study-plan', { ...body, useAi: false }),
  setPlanItem: (id: number, status: 'TODO' | 'DONE' | 'SKIPPED') =>
    api.put<StudyPlan>(`/me/study-plan/items/${id}`, { status }),
  readiness: (examId: number) => api.get<Readiness>(`/me/exam-readiness/${examId}`),
  assistant: (question: string, courseId?: number) =>
    api.post<{ answer: string; basedOn: string[] }>('/me/assistant', { question, courseId }),
  upcomingExams: () => api.get<UpcomingExam[]>('/me/exams?phase=UPCOMING'),

  classOverview: (courseId: number) => api.get<ClassOverview>(`/lecturer/courses/${courseId}/analytics`),
  classTopics: (courseId: number) => api.get<ClassTopic[]>(`/lecturer/courses/${courseId}/topics`),
  heatmap: (courseId: number) => api.get<Heatmap>(`/lecturer/courses/${courseId}/heatmap`),
  questionStats: (courseId: number) => api.get<QuestionStat[]>(`/lecturer/courses/${courseId}/questions`),
  classStudents: (courseId: number, search?: string) =>
    api.get<ClassStudent[]>(`/lecturer/courses/${courseId}/students${query({ search })}`),
  insight: (studentId: number, courseId: number) =>
    api.get<StudentInsight>(`/lecturer/students/${studentId}/insight?courseId=${courseId}`),
  lecturerOverview: () => api.get<LecturerCourseRow[]>('/lecturer/overview'),
}

export const statusLabel: Record<TopicStatus, string> = {
  WEAK: 'Weak',
  NEEDS_IMPROVEMENT: 'Needs work',
  GOOD: 'Good',
  STRONG: 'Strong',
}
export const trendLabel: Record<Trend, string> = {
  IMPROVING: 'Improving',
  STABLE: 'Steady',
  DECLINING: 'Dropping',
  NOT_ENOUGH_DATA: 'Not enough results yet',
}
