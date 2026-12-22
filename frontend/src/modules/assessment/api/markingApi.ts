import { api } from '../../../lib/api'
import type { AttemptRow, ExamResults, IntegrityRow, MarkingView } from './markingTypes'

/** Calls for marking and releasing results (lecturer). */
export const markingApi = {
  attempts: (examId: number) => api.get<AttemptRow[]>(`/exams/${examId}/attempts`),
  marking: (attemptId: number) => api.get<MarkingView>(`/attempts/${attemptId}/marking`),
  saveMarks: (
    attemptId: number,
    marks: { questionId: number; marksAwarded: number; feedback?: string }[],
    overallFeedback?: string,
  ) =>
    api.put<{ resultId: number; score: number; totalMarks: number; status: string }>(
      `/attempts/${attemptId}/marks`,
      { marks, overallFeedback },
    ),
  results: (examId: number) => api.get<ExamResults>(`/exams/${examId}/results`),
  verify: (examId: number) =>
    api.post<{ verified: number; skipped: number }>(`/exams/${examId}/results/verify`, {}),
  release: (examId: number) => api.post<{ released: number }>(`/exams/${examId}/results/release`, {}),
  integrity: (examId: number) => api.get<IntegrityRow[]>(`/exams/${examId}/integrity`),
  markingQueue: () =>
    api.get<
      {
        examId: number
        title: string
        courseTitle: string
        toMark: number
        unreleased: number
        submitted: number
      }[]
    >('/lecturer/marking-queue'),
}
