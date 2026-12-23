import { api, query } from '../../../lib/api'
import type { Priority, TopicPerformance, TopicStatus, Trend } from './progressApi'

/** The main numbers of a class. */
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

/** How well the class knows one topic. */
export interface ClassTopic {
  topicId: number
  topicName: string
  classPercentage?: number | null
  status?: TopicStatus | null
  studentsWeak: number
  studentsAssessed: number
}

/** A table of students and topics. */
export interface Heatmap {
  topics: { id: number; name: string }[]
  students: {
    studentId: number
    fullName: string
    studentNumber?: string | null
    cells: { topicId: number; percentage?: number | null; status?: TopicStatus | null }[]
  }[]
}

/** How many students got a question right. */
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

/** One student in the class list. */
export interface ClassStudent {
  studentId: number
  fullName: string
  studentNumber?: string | null
  overallPercentage?: number | null
  weakTopics: number
  trend: Trend
}

/** Everything a lecturer sees about one student. */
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

/** One of the lecturer's courses with its main numbers. */
export interface LecturerCourseRow {
  courseId: number
  title: string
  students: number
  classAverage?: number | null
  strugglingStudents: number
  weakestTopic?: { topicId: number; name: string; classPercentage: number } | null
}

/** Calls for the lecturer's class analytics. */
export const classApi = {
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
