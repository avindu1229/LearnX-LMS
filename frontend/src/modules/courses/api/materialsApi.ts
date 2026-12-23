import { api, query } from '../../../lib/api'
import type { Lang, PersonRef } from './sharedTypes'

/** One learning material: a file, a link, a note or the recording of a class. */
export interface Material {
  id: number
  courseId: number
  topicId: number
  topicName: string
  title: string
  description?: string | null
  kind: 'FILE' | 'NOTE' | 'LINK' | 'VIDEO'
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

/** A material that the student opened before and did not finish. */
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

/** Calls for learning materials. */
export const materialsApi = {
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
}
