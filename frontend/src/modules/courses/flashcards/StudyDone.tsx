import { Trophy } from 'lucide-react'
import { Button } from '../../../components/Button'
import { plural } from '../../../lib/format'

/** The end of a study round. */
export function StudyDone({
  total,
  forgotten,
  onClose,
}: {
  total: number
  forgotten: number
  onClose: () => void
}) {
  return (
    <section className="card study-done">
      <span className="study-trophy">
        <Trophy size={34} />
      </span>
      <h2>You studied {plural(total, 'card')}!</h2>
      <p className="muted">
        {forgotten === 0
          ? 'You remembered all of them.'
          : `You forgot ${forgotten} at first, and learned ${forgotten === 1 ? 'it' : 'them'} again.`}{' '}
        We will show each card again when it is the right day.
      </p>
      <Button onClick={onClose}>Back to my flashcards</Button>
    </section>
  )
}
