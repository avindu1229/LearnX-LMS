import { useState } from 'react'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { percent } from '../api/learningPathApi'
import { practiceApi, type PracticeResult, type PracticeSet } from '../api/practiceApi'
import { starScore } from './practiceOptions'

/** The student's answer to one question. */
export type PracticeAnswer = { optionId?: number; text?: string }

/** All my answers. The key is the id of the question. */
export type PracticeAnswers = Record<number, PracticeAnswer>

/** True when the student chose or typed something. */
export const hasAnswer = (answer?: PracticeAnswer) => !!answer?.optionId || !!answer?.text?.trim()

/** The answers of an old practice. A new one has none. */
function savedAnswers(set: PracticeSet): PracticeAnswers {
  const answers: PracticeAnswers = {}
  for (const q of set.questions)
    if (q.studentAnswer)
      answers[q.id] = q.type === 'MCQ' ? { optionId: Number(q.studentAnswer) } : { text: q.studentAnswer }
  return answers
}

/** The result of an old practice, or null when it was not checked yet. */
function savedResult(set: PracticeSet): PracticeResult | null {
  if (!set.checked) return null
  const results = set.questions.map((q) => ({
    questionId: q.id,
    isCorrect: q.isCorrect ?? null,
    correctAnswer: q.correctAnswer ?? '',
    explanation: q.explanation,
  }))
  return { score: set.score ?? 0, total: set.total, results }
}

/** Keeps my answers, and lets the server check them. */
export function usePracticeAnswers(set: PracticeSet) {
  const [answers, setAnswers] = useState(() => savedAnswers(set))
  const [result, setResult] = useState(() => savedResult(set))
  const [busy, setBusy] = useState(false)

  const setAnswer = (questionId: number, answer: PracticeAnswer) =>
    setAnswers((old) => ({ ...old, [questionId]: answer }))

  const check = async () => {
    setBusy(true)
    try {
      const mine = set.questions.map((q) => ({ questionId: q.id, ...answers[q.id] }))
      const checked = await practiceApi.checkPractice(set.id, mine)
      setResult(checked)
      if (percent(checked.score, checked.total) >= starScore) celebrate()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return { answers, setAnswer, result, busy, check }
}
