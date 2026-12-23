import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { markingApi } from '../api/markingApi'
import type { MarkingView } from '../api/markingTypes'

/** What the lecturer types for one answer. */
export type MarkInput = { marks: number | ''; feedback: string }

/** Keeps the marks that the lecturer types, and saves them. */
export function useMarks(m: MarkingView, onSaved: () => void) {
  const [marks, setMarks] = useState(
    () =>
      Object.fromEntries(
        m.answers.map((a) => [a.questionId, { marks: a.marksAwarded ?? '', feedback: a.feedback ?? '' }]),
      ) as Record<number, MarkInput>,
  )
  const [overall, setOverall] = useState(m.overallFeedback ?? '')
  const [busy, setBusy] = useState(false)
  const released = m.result?.status === 'RELEASED'
  const total = m.answers.reduce((s, a) => s + Number(marks[a.questionId].marks || 0), 0)
  const max = m.answers.reduce((s, a) => s + a.maxMarks, 0)

  const save = async () => {
    setBusy(true)
    try {
      const list = m.answers
        .filter((a) => marks[a.questionId].marks !== '')
        .map((a) => ({
          questionId: a.questionId,
          marksAwarded: Number(marks[a.questionId].marks),
          feedback: marks[a.questionId].feedback || undefined,
        }))
      const r = await markingApi.saveMarks(m.attempt.id, list, overall || undefined)
      notify.success(`Saved: ${r.score} / ${r.totalMarks}`)
      onSaved()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return { marks, setMarks, overall, setOverall, busy, released, total, max, save }
}
