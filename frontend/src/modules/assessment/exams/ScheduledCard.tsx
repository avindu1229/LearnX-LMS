import { CalendarClock } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { formatDateTime } from '../../../lib/format'
import { type Exam, examsApi } from '../api/examsApi'
import { relTime } from '../shared/examTime'

/** What ScheduledCard needs. */
type ScheduledCardProps = {
  exam: Exam
  run: (fn: () => Promise<unknown>, done: string) => Promise<void>
  reason: string
  setReason: Dispatch<SetStateAction<string>>
}

/** The exam already has a date: show it, with buttons to unschedule or cancel. */
export function ScheduledCard({ exam, run, reason, setReason }: ScheduledCardProps) {
  return (
    <Card title="Scheduled" icon={CalendarClock}>
      <p>
        Opens <strong>{formatDateTime(exam.startsAt!)}</strong> ({relTime(exam.startsAt)}), closes{' '}
        <strong>{formatDateTime(exam.endsAt!)}</strong>. Students were notified.
      </p>
      <div className="row">
        {exam.phase === 'UPCOMING' ? (
          <Button
            variant="secondary"
            onClick={() => run(() => examsApi.unschedule(exam.id), 'Back to draft')}
          >
            Unschedule (edit again)
          </Button>
        ) : null}
      </div>
      <div className="row mt">
        <TextField label="Reason for cancelling" value={reason} onChange={(e) => setReason(e.target.value)} />
        <Button
          variant="danger"
          disabled={reason.trim().length < 3}
          onClick={() => run(() => examsApi.cancel(exam.id, reason), 'Exam cancelled; students were told')}
        >
          Cancel exam
        </Button>
      </div>
    </Card>
  )
}
