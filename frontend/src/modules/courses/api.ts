import { api, query } from '../../lib/api'

export type Lang = 'EN' | 'SI' | 'BI'
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD'
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'EN', label: 'English' },
  { value: 'SI', label: 'සිංහල' },
  { value: 'BI', label: 'Singlish' },
]
export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
export interface PersonRef {
  id: number
  fullName: string
}

export interface Subject {
  id: number
  name: string
  description?: string | null
  courseCount: number
}
export interface CourseSummary {
  id: number
  courseCode: string
  title: string
  subject: { id: number; name: string }
  lecturer: PersonRef
  semester?: string | null
  academicYear?: string | null
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  topicCount: number
  studentCount: number
  priceLkr: number
}
export interface Topic {
  id: number
  courseId: number
  name: string
  description?: string | null
  orderNo: number
  materialCount: number
}
export interface CourseDetail extends CourseSummary {
  description?: string | null
  topics: Topic[]
  isOwner: boolean
  enrollmentStatus?: string | null
  createdAt: string
  updatedAt: string
}
export interface CourseInput {
  subjectId: number
  courseCode: string
  title: string
  description?: string
  semester?: string
  academicYear?: string
  priceLkr: number
  lecturerId?: number
}
export interface Material {
  id: number
  courseId: number
  topicId: number
  topicName: string
  title: string
  description?: string | null
  kind: 'FILE' | 'NOTE' | 'LINK'
  language: Lang
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  textStatus: 'PENDING' | 'INDEXED' | 'NO_TEXT' | 'FAILED'
  fileName?: string | null
  fileSize?: number | null
  contentType?: string | null
  url?: string | null
  noteText?: string | null
  uploadedBy: PersonRef
  uploadedAt: string
  updatedAt: string
  isCompleted?: boolean | null
}
export interface CourseStudent {
  studentId: number
  fullName: string
  studentNumber: string
  status: string
  source: string
  enrolledAt: string
}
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
export interface LearningResource {
  kind: string
  id: number
  title: string
  language: Lang
  link: string
}

// AI
export interface Source {
  materialId: number
  materialTitle: string
  sectionId: number
  pageNumber?: number | null
  snippet: string
}
export interface Conversation {
  id: number
  courseId?: number | null
  courseTitle?: string | null
  mode: 'TUTOR' | 'COURSE'
  language: Lang
  title: string
  createdAt: string
  updatedAt: string
}
export interface ChatMessage {
  id: number
  role: 'USER' | 'ASSISTANT'
  content: string
  sources: Source[]
  createdAt: string
}
export interface PracticeQuestion {
  id: number
  type: 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER'
  text: string
  options?: { id: number; text: string }[] | null
  studentAnswer?: string | null
  isCorrect?: boolean | null
  correctAnswer?: string | null
  explanation?: string | null
}
export interface PracticeSet {
  id: number
  courseId: number
  topicId: number
  topicName: string
  questionType: string
  difficulty: Difficulty
  language: Lang
  questions: PracticeQuestion[]
  checked: boolean
  score?: number | null
  total: number
  createdAt: string
}
export interface PracticeResult {
  score: number
  total: number
  results: {
    questionId: number
    isCorrect: boolean | null
    correctAnswer: string
    explanation?: string | null
  }[]
}
export interface FlashcardSet {
  id: number
  courseId: number
  topicId: number
  topicName: string
  title: string
  language: Lang
  source: 'AI' | 'MANUAL'
  visibility: 'PRIVATE' | 'SHARED'
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  cardCount: number
  owner: PersonRef
  isMine: boolean
  dueCount: number
  createdAt: string
}
export interface Flashcard {
  id: number
  front: string
  back: string
  orderNo: number
  nextDueAt?: string | null
}
export type FlashcardSetDetail = FlashcardSet & { cards: Flashcard[] }

export const coursesApi = {
  subjects: () => api.get<Subject[]>('/subjects'),
  createSubject: (b: { name: string; description?: string }) => api.post<Subject>('/admin/subjects', b),
  updateSubject: (id: number, b: { name: string; description?: string }) =>
    api.put<Subject>(`/admin/subjects/${id}`, b),
  deleteSubject: (id: number) => api.delete(`/admin/subjects/${id}`),

  mine: () => api.get<CourseSummary[]>('/courses/mine'),
  course: (id: number) => api.get<CourseDetail>(`/courses/${id}`),
  create: (b: CourseInput) => api.post<CourseDetail>('/courses', b),
  update: (id: number, b: CourseInput) => api.put<CourseDetail>(`/courses/${id}`, b),
  setStatus: (id: number, status: string) => api.post<CourseDetail>(`/courses/${id}/status`, { status }),
  adminCourses: (p: { search?: string; status?: string; page: number }) =>
    api.get<Paged<CourseSummary>>(`/admin/courses${query(p)}`),
  lecturerOptions: () => api.get<PersonRef[]>('/admin/lecturer-options'),
  students: (id: number, p: { search?: string; page: number }) =>
    api.get<Paged<CourseStudent>>(`/courses/${id}/students${query(p)}`),
  enroll: (studentId: number, courseId: number) => api.post('/admin/enrollments', { studentId, courseId }),
  unenroll: (studentId: number, courseId: number) =>
    api.delete(`/admin/enrollments/${studentId}/${courseId}`),

  topics: (courseId: number) => api.get<Topic[]>(`/courses/${courseId}/topics`),
  createTopic: (courseId: number, b: { name: string; description?: string }) =>
    api.post<Topic>(`/courses/${courseId}/topics`, b),
  updateTopic: (id: number, b: { name: string; description?: string }) => api.put<Topic>(`/topics/${id}`, b),
  reorderTopics: (courseId: number, topicIds: number[]) =>
    api.put(`/courses/${courseId}/topics/order`, { topicIds }),
  deleteTopic: (id: number) => api.delete(`/topics/${id}`),

  materials: (courseId: number, p: { topicId?: number } = {}) =>
    api.get<Material[]>(`/courses/${courseId}/materials${query(p)}`),
  material: (id: number) => api.get<Material>(`/materials/${id}`),
  createMaterial: (courseId: number, form: FormData) =>
    api.upload<Material>(`/courses/${courseId}/materials`, form),
  updateMaterial: (
    id: number,
    b: { title: string; description?: string | null; topicId: number; language: Lang; status: string },
  ) => api.put<Material>(`/materials/${id}`, b),
  archiveMaterial: (id: number) => api.delete(`/materials/${id}`),
  completeMaterial: (id: number) => api.post(`/materials/${id}/complete`),
  continueLearning: () => api.get<ContinueItem[]>('/me/learning/continue'),
  downloadUrl: (id: number) => `/api/materials/${id}/download`,

  // AI tutor / Ask my course
  conversations: (courseId?: number) => api.get<Conversation[]>(`/ai/conversations${query({ courseId })}`),
  createConversation: (b: { mode: 'TUTOR' | 'COURSE'; courseId?: number; language: Lang; title?: string }) =>
    api.post<Conversation>('/ai/conversations', b),
  conversation: (id: number) =>
    api.get<Conversation & { messages: ChatMessage[] }>(`/ai/conversations/${id}`),
  send: (id: number, b: { content: string; topicId?: number; language?: Lang }) =>
    api.post<{ userMessage: ChatMessage; assistantMessage: ChatMessage }>(
      `/ai/conversations/${id}/messages`,
      b,
    ),
  deleteConversation: (id: number) => api.delete(`/ai/conversations/${id}`),
  usage: () => api.get<{ usedToday: number; dailyLimit: number }>('/ai/usage'),
  aiStatus: () =>
    api.get<{
      provider: string
      model: string
      fallbackModel?: string
      configured: boolean
      callsToday: number
      failuresToday: number
    }>('/admin/ai/status'),

  summary: (b: {
    courseId: number
    materialId?: number
    topicId?: number
    length: 'SHORT' | 'MEDIUM' | 'DETAILED'
    language: Lang
  }) => api.post<{ summary: string; sources: Source[]; cached: boolean }>('/ai/summary', b),
  createPractice: (b: {
    courseId: number
    topicId: number
    questionType: string
    difficulty: Difficulty
    count: number
    language: Lang
  }) => api.post<PracticeSet>('/ai/practice', b),
  practiceList: (courseId?: number) => api.get<Paged<PracticeSet>>(`/ai/practice${query({ courseId })}`),
  practice: (id: number) => api.get<PracticeSet>(`/ai/practice/${id}`),
  checkPractice: (id: number, answers: { questionId: number; optionId?: number; text?: string }[]) =>
    api.post<PracticeResult>(`/ai/practice/${id}/check`, { answers }),

  flashcardSets: (courseId: number, topicId?: number) =>
    api.get<FlashcardSet[]>(`/courses/${courseId}/flashcard-sets${query({ topicId })}`),
  generateFlashcards: (b: {
    courseId: number
    topicId: number
    materialId?: number
    count: number
    language: Lang
    title?: string
  }) => api.post<FlashcardSetDetail>('/flashcard-sets/generate', b),
  createFlashcards: (b: {
    courseId: number
    topicId: number
    title: string
    language: Lang
    cards: { front: string; back: string }[]
  }) => api.post<FlashcardSetDetail>('/flashcard-sets', b),
  flashcardSet: (id: number) => api.get<FlashcardSetDetail>(`/flashcard-sets/${id}`),
  updateFlashcards: (
    id: number,
    b: { title: string; language: Lang; cards: { id?: number; front: string; back: string }[] },
  ) => api.put<FlashcardSetDetail>(`/flashcard-sets/${id}`, b),
  publishFlashcards: (id: number) => api.post<FlashcardSet>(`/flashcard-sets/${id}/publish`),
  archiveFlashcards: (id: number) => api.post<FlashcardSet>(`/flashcard-sets/${id}/archive`),
  deleteFlashcards: (id: number) => api.delete(`/flashcard-sets/${id}`),
  review: (id: number, cardId: number, rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') =>
    api.post<{ nextDueAt: string }>(`/flashcard-sets/${id}/review`, { cardId, rating }),
  due: (courseId?: number) =>
    api.get<{ setId: number; setTitle: string; card: Flashcard }[]>(
      `/me/flashcards/due${query({ courseId })}`,
    ),
}

export const courseColors = ['#2f54eb', '#d97706', '#0891b2', '#db2777', '#4d7c0f']
export const courseColor = (id: number) => courseColors[id % courseColors.length]
export const fileSize = (b?: number | null) =>
  b == null
    ? ''
    : b > 1_048_576
      ? `${(b / 1_048_576).toFixed(1)} MB`
      : `${Math.max(1, Math.round(b / 1024))} KB`
