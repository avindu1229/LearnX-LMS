import { useCallback, useEffect } from 'react'
import { type Attempt, type AttemptQuestion, takeExamApi } from '../api/takeExamApi'

/** Tells the server which question is open, and when the student leaves the page. */
export function useExamEvents(attempt: Attempt, q: AttemptQuestion) {
  // Integrity signals (VIEW, FOCUS_LOST, FOCUS_BACK). The server decides what they mean.
  const sendEvent = useCallback(
    (type: string, questionId?: number) => {
      takeExamApi.events(attempt.id, [{ type, questionId, at: new Date().toISOString() }]).catch(() => {})
    },
    [attempt.id],
  )
  useEffect(() => {
    if (q) sendEvent('VIEW', q.questionId)
  }, [q?.questionId, sendEvent]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onVis = () => sendEvent(document.hidden ? 'FOCUS_LOST' : 'FOCUS_BACK')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [sendEvent])
}
