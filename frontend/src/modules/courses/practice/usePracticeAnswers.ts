import { useState } from 'react'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { practiceApi, type PracticeResult, type PracticeSet } from '../api/practiceApi'

/** The student's answer to one question. */
export type PracticeAnswer = { optionId?: number; text?: string }

/** Keeps my answers, and lets the server check them. */
export function usePracticeAnswers(set: PracticeSet, onDone: () => void) {
  const [answers, setAnswers] = useState<Record<number, PracticeAnswer>>(
    Object.fromEntries(
      set.questions
        .filter((q) => q.studentAnswer)
        .map((q) => [
          q.id,
          q.type === 'MCQ' ? { optionId: Number(q.studentAnswer) } : { text: q.studentAnswer ?? '' },
        ]),
    ),
  )
  const [result, setResult] = useState<PracticeResult | null>(
    set.checked
      ? {
          score: set.score ?? 0,
          total: set.total,
          results: set.questions.map((q) => ({
            questionId: q.id,
            isCorrect: q.isCorrect ?? null,
            correctAnswer: q.correctAnswer ?? '',
            explanation: q.explanation,
          })),
        }
      : null,
  )
  const [busy, setBusy] = useState(false)
  const check = async () => {
    setBusy(true)
    try {
      const r = await practiceApi.checkPractice(
        set.id,
        set.questions.map((q) => ({ questionId: q.id, ...answers[q.id] })),
      )
      setResult(r)
      onDone()
      if (r.score === r.total) celebrate()
      notify.success(`You scored ${r.score} / ${r.total}. +10 XP`)
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const res = (id: number) => result?.results.find((r) => r.questionId === id)
  return { answers, setAnswers, result, busy, check, res }
}
