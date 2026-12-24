/**
 * Pop-up messages ("toasts") and small celebrations. Use these instead of alert().
 *
 *   notify.success('Course saved')
 *   notify.error('Could not upload the file')
 *   celebrate()            // confetti, e.g. when a student finishes a course or passes an exam
 */
import confetti from 'canvas-confetti'
import { toast } from 'sonner'

/** Small pop-up messages in the corner. */
export const notify = {
  success: (message: string) => toast.success(message),
  error: (message: string) => toast.error(message),
  info: (message: string) => toast(message),
}

/** Draws the confetti. No worker: the security rules of the website do not allow one. */
const throwConfetti = confetti.create(undefined, { useWorker: false, resize: true })

/** Confetti. Skipped for people who turned off movement on their computer. */
export function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const colors = ['#2f54eb', '#f59e0b', '#06b6d4', '#fcd34d']
  throwConfetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors })
}
