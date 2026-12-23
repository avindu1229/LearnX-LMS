import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '../../../lib/notify'
import { type Attempt, takeExamApi } from '../api/takeExamApi'

/** Counts down, and hands in the exam when the student is ready or when the time is over. */
export function useExamTimer(attempt: Attempt, onClosed: (a: Attempt) => void) {
  // Difference between the server clock and this computer's clock, measured once.
  const [offset] = useState(() => new Date(attempt.serverNow).getTime() - Date.now())
  const [now, setNow] = useState(() => Date.now() + offset)
  const [submitting, setSubmitting] = useState(false)
  const closing = useRef(false)
  const timeLeft = Math.max(0, new Date(attempt.expiresAt).getTime() - now)

  // Hands in the exam, only once.
  const finish = useCallback(async () => {
    if (closing.current) return
    closing.current = true
    setSubmitting(true)
    try {
      await takeExamApi.submit(attempt.id)
    } catch {
      /* the server auto-submits anyway */
    }
    onClosed(await takeExamApi.attempt(attempt.id))
  }, [attempt.id, onClosed])

  // Looks at the clock every second.
  useEffect(() => {
    const t = window.setInterval(() => {
      const n = Date.now() + offset
      setNow(n)
      if (n >= new Date(attempt.expiresAt).getTime() && !closing.current) {
        notify.info('Time is up. Your answers were submitted.')
        void finish()
      }
    }, 1000)
    return () => window.clearInterval(t)
  }, [offset, attempt.expiresAt, finish])

  return { timeLeft, submitting, finish }
}
