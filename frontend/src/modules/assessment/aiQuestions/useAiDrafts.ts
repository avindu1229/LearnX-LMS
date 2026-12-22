import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Question, questionsApi } from '../api/questionsApi'
import type { DraftRequest } from './DraftOptions'

/** Asks the AI for questions, and approves or rejects them. */
export function useAiDrafts(cid: number, o: DraftRequest, tid: number) {
  const [drafts, setDrafts] = useState<Question[]>([])
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Question | null>(null)

  const generate = async () => {
    setBusy(true)
    try {
      const r = await questionsApi.aiGenerate(cid, {
        ...o,
        topicId: tid,
        type: o.type || undefined,
        focus: o.focus || undefined,
      })
      setDrafts(r.questions)
      notify.success(
        `${r.questions.length} draft questions ready for review${r.rejected ? ` (${r.rejected} unusable AI items were dropped)` : ''}`,
      )
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const setStatus = async (q: Question, status: string) => {
    const reason = status === 'REJECTED' ? (window.prompt('Why is this question rejected?') ?? '') : undefined
    if (status === 'REJECTED' && !reason) return
    try {
      const u = await questionsApi.setQuestionStatus(q.id, status, reason)
      setDrafts(drafts.map((d) => (d.id === u.id ? u : d)))
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const approveAll = async () => {
    const ids = drafts.filter((d) => d.status === 'DRAFT').map((d) => d.id)
    if (!ids.length) return
    await questionsApi.bulkStatus(cid, ids, 'APPROVED')
    setDrafts(drafts.map((d) => (ids.includes(d.id) ? { ...d, status: 'APPROVED' } : d)))
    notify.success(`${ids.length} questions approved`)
  }
  return { drafts, setDrafts, busy, editing, setEditing, generate, setStatus, approveAll }
}
