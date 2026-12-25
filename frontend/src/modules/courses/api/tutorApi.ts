import { api, query } from '../../../lib/api'
import type { Lang } from './sharedTypes'

/** Where the AI found its answer. */
export interface Source {
  materialId: number
  materialTitle: string
  sectionId: number
  pageNumber?: number | null
  snippet: string
  /** Empty in old chats. */
  courseId?: number | null
}

/** One chat with the AI tutor. */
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

/** One message in a chat. */
export interface ChatMessage {
  id: number
  role: 'USER' | 'ASSISTANT'
  content: string
  sources: Source[]
  createdAt: string
}

/** Calls for the AI tutor and AI summaries. */
export const tutorApi = {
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
}
