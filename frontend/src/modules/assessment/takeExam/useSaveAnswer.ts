import type { Dispatch, SetStateAction } from 'react'
import { ApiError } from '../../../lib/api'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Attempt, type AttemptQuestion, takeExamApi } from '../api/takeExamApi'

/** One waiting save for each question. */
const saveTimers = new Map<string, number>()

/** What the "saved" text shows. */
export type Save = 'idle' | 'saving' | 'saved' | 'error'

/** Saves every answer while the student writes. Typed text waits a moment before it is saved. */
export function useSaveAnswer(
  setSave: Dispatch<SetStateAction<Save>>,
  attempt: Attempt,
  onClosed: (a: Attempt) => void,
  setQuestions: Dispatch<SetStateAction<AttemptQuestion[]>>,
  questions: AttemptQuestion[],
  q: AttemptQuestion,
) {
  const put = async (questionId: number, body: { optionId?: number; text?: string; flagged?: boolean }) => {
    setSave('saving')
    try {
      await takeExamApi.saveAnswer(attempt.id, questionId, body)
      setSave('saved')
    } catch (e) {
      setSave('error')
      if (e instanceof ApiError && e.code === 'attempt_closed') {
        notify.info('This attempt is closed.')
        onClosed(await takeExamApi.attempt(attempt.id))
      } else notify.error(errorMessage(e))
    }
  }
  const answer = (patch: { optionId?: number; text?: string }, debounce = false) => {
    setQuestions(
      questions.map((x) => (x.questionId === q.questionId ? { ...x, answer: { ...x.answer, ...patch } } : x)),
    )
    const key = `${attempt.id}:${q.questionId}`
    window.clearTimeout(saveTimers.get(key))
    if (debounce) {
      setSave('saving')
      saveTimers.set(
        key,
        window.setTimeout(() => put(q.questionId, patch), 1200),
      )
    } else void put(q.questionId, patch)
  }
  const flag = () => {
    setQuestions(questions.map((x) => (x.questionId === q.questionId ? { ...x, flagged: !x.flagged } : x)))
    void put(q.questionId, { flagged: !q.flagged })
  }
  return { answer, flag }
}
