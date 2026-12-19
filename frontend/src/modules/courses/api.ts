import { api } from '../../lib/api'

export interface CourseSummary {
  id: number
  courseCode: string
  title: string
  subjectName: string
  lecturerName: string
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  priceLkr: number
}

export interface SubjectItem {
  id: number
  name: string
  description: string | null
}

export interface LecturerOption {
  id: number
  fullName: string
  email: string
}

export interface CourseTopic {
  id: number
  name: string
  description: string | null
  orderNo: number
}

export interface CourseContent {
  id: number
  courseId: number
  topicId: number | null
  topicName: string | null
  itemType: 'MATERIAL' | 'LIVE_CLASS' | 'RECORDING'
  platform: string | null
  title: string
  description: string | null
  url: string | null
  fileName: string | null
  scheduledAt: string | null
  createdAt: string
}

export interface CourseQuizSummary {
  id: number
  courseId: number
  topicId: number | null
  title: string
  description: string | null
  timeLimitMinutes: number
  isPublished: boolean
  questionCount: number
  createdAt: string
}

export interface CourseDetail {
  id: number
  courseCode: string
  title: string
  description: string | null
  subjectName: string
  lecturerId: number
  lecturerName: string
  semester: string | null
  academicYear: string | null
  priceLkr: number
  status: string
  topics: CourseTopic[]
  contents: CourseContent[]
  quizzes: CourseQuizSummary[]
}

export interface QuizQuestion {
  id: number
  questionText: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctOption: string | null
}

export interface QuizAttempt {
  id: number
  score: number
  totalQuestions: number
  submittedAt: string
}

export interface QuizDetail {
  id: number
  courseId: number
  title: string
  description: string | null
  timeLimitMinutes: number
  questions: QuizQuestion[]
  attempts: QuizAttempt[]
}

export const coursesApi = {
  mine: () => api.get<CourseSummary[]>('/courses/mine'),
  all: () => api.get<CourseSummary[]>('/courses/all'),
  subjects: () => api.get<SubjectItem[]>('/courses/subjects'),
  createSubject: (name: string, description?: string) => api.post<SubjectItem>('/courses/subjects', { name, description }),
  lecturers: () => api.get<LecturerOption[]>('/courses/lecturers'),
  createCourse: (body: {
    subjectId: number
    lecturerId?: number
    courseCode: string
    title: string
    description?: string
    semester?: string
    academicYear?: string
    priceLkr: number
    status: string
  }) => api.post<{ id: number; courseCode: string }>('/courses', body),
  detail: (courseId: number) => api.get<CourseDetail>(`/courses/${courseId}`),
  addTopic: (courseId: number, name: string, description?: string) =>
    api.post<CourseTopic>(`/courses/${courseId}/topics`, { name, description }),
  addContent: (courseId: number, form: FormData) => api.upload<{ id: number }>(`/courses/${courseId}/contents`, form),
  materialUrl: (courseId: number, contentId: number) => `/api/courses/${courseId}/contents/${contentId}/file`,
  deleteContent: (courseId: number, contentId: number) => api.delete(`/courses/${courseId}/contents/${contentId}`),
  createQuiz: (
    courseId: number,
    body: {
      title: string
      description?: string
      topicId?: number | null
      timeLimitMinutes: number
      questions: Array<{
        questionText: string
        optionA: string
        optionB: string
        optionC: string
        optionD: string
        correctOption: string
      }>
    },
  ) => api.post<{ id: number }>(`/courses/${courseId}/quizzes`, body),
  getQuiz: (courseId: number, quizId: number) => api.get<QuizDetail>(`/courses/${courseId}/quizzes/${quizId}`),
  submitQuizAttempt: (courseId: number, quizId: number, answers: Record<number, string>) =>
    api.post<{ attemptId: number; score: number; totalQuestions: number }>(
      `/courses/${courseId}/quizzes/${quizId}/attempt`,
      { answers },
    ),
  deleteQuiz: (courseId: number, quizId: number) => api.delete(`/courses/${courseId}/quizzes/${quizId}`),
}
