import { api, query } from '../../../lib/api'
import type { PracticeQuestion, PracticeResult } from '../../courses/api/practiceApi'
import type { PracticeAnswers } from '../../courses/practice/usePracticeAnswers'

/** The questions about one topic. The right answers stay on the server until the check. */
export interface TopicPaper {
  topicId: number
  topicName: string
  courseTitle: string
  questions: PracticeQuestion[]
}

/** A paper that a classmate sent to the class. */
export interface Challenge {
  id: number
  topicId: number
  topicName: string
  courseTitle: string
  fromName: string
  createdAt: string
  questions: number
  doneBy: number
  myScore?: number | null
  myTotal?: number | null
}

/** Writes the answers in the way the server wants them. */
const body = (answers: PracticeAnswers) => ({
  answers: Object.entries(answers).map(([id, answer]) => ({ questionId: Number(id), ...answer })),
})

/** Calls for the question bank of a topic and the challenges between students. */
export const questionBankApi = {
  paper: (topicId: number) => api.get<TopicPaper>(`/me/topics/${topicId}/questions`),
  checkPaper: (topicId: number, answers: PracticeAnswers) =>
    api.post<PracticeResult>(`/me/topics/${topicId}/questions/check`, body(answers)),
  challenges: (topicId?: number) => api.get<Challenge[]>(`/me/challenges${query({ topicId })}`),
  challenge: (id: number) =>
    api.get<{ challenge: Challenge; questions: PracticeQuestion[] }>(`/me/challenges/${id}`),
  checkChallenge: (id: number, answers: PracticeAnswers) =>
    api.post<PracticeResult>(`/me/challenges/${id}/check`, body(answers)),
  sendChallenge: (topicId: number) => api.post<{ id: number }>(`/me/topics/${topicId}/challenges`),
}
