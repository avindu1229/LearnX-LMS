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

export const coursesApi = {
  mine: () => api.get<CourseSummary[]>('/courses/mine'),
}
