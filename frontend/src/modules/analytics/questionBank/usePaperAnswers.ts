import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { PracticeQuestion, PracticeResult } from '../../courses/api/practiceApi'
import {
  hasAnswer,
  type PracticeAnswer,
  type PracticeAnswers,
} from '../../courses/practice/usePracticeAnswers'

/** Keeps the answers of a paper and lets the server mark them. `send` is the call to the server. */
export function usePaperAnswers(
  questions: PracticeQuestion[],
  send: (answers: PracticeAnswers) => Promise<PracticeResult>,
) {
  const [answers, setAnswers] = useState<PracticeAnswers>({})
  const [result, setResult] = useState<PracticeResult | null>(null)
  const [busy, setBusy] = useState(false)
  const answered = questions.filter((q) => hasAnswer(answers[q.id])).length

  /** Remembers one answer. */
  const setAnswer = (questionId: number, answer: PracticeAnswer) =>
    setAnswers((old) => ({ ...old, [questionId]: answer }))

  /** Sends all answers. Says if it worked. */
  const check = async () => {
    setBusy(true)
    try {
      setResult(await send(answers))
      window.scrollTo({ top: 0 })
      return true
    } catch (e) {
      notify.error(errorMessage(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  /** Starts the same paper again. */
  const again = () => {
    setAnswers({})
    setResult(null)
  }

  return { answers, setAnswer, answered, ready: answered === questions.length, result, busy, check, again }
}

/** Everything that usePaperAnswers gives. */
export type PaperAnswers = ReturnType<typeof usePaperAnswers>
