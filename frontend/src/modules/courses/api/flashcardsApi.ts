import { api, query } from '../../../lib/api'
import type { Lang, PersonRef } from './sharedTypes'

/** A set of flashcards in a list. */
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

/** One card: a question on the front, the answer on the back. */
export interface Flashcard {
  id: number
  front: string
  back: string
  orderNo: number
  nextDueAt?: string | null
}

/** A set with all its cards. */
export type FlashcardSetDetail = FlashcardSet & { cards: Flashcard[] }

/** Calls for flashcards. */
export const flashcardsApi = {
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
