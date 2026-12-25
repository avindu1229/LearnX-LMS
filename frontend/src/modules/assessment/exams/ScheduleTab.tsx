import { CalendarClock, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Exam, examsApi } from '../api/examsApi'
import { toLocalInput } from '../shared/examTime'
import { ScheduledCard } from './ScheduledCard'

/** Choose when students can sit the exam. */
export function ScheduleTab({ exam, onChange }: { exam: Exam; onChange: () => void }) {
  const [s, setS] = useState(() => {
    const start = new Date(Date.now() + 86400000)
    start.setMinutes(0, 0, 0)
    return {
      startsAt: toLocalInput(start),
      endsAt: toLocalInput(new Date(start.getTime() + Math.max(exam.durationMinutes, 60) * 60000)),
    }
  })
  const [reason, setReason] = useState('')
  const run = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn()
      notify.success(done)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  if (exam.status === 'SCHEDULED')
    return <ScheduledCard exam={exam} run={run} reason={reason} setReason={setReason} />
  if (exam.status !== 'DRAFT')
    return (
      <Card>
        <p className="muted">This exam is {exam.status.toLowerCase()}.</p>
      </Card>
    )
  return (
    <Card title="Schedule the exam" icon={CalendarClock}>
      <p className="muted small">
        Each student gets {exam.durationMinutes} minutes from when they start, but never past the closing
        time. Students in the course are notified.
      </p>
      <div className="form-row">
        <TextField
          label="Opens"
          type="datetime-local"
          value={s.startsAt}
          onChange={(e) => setS({ ...s, startsAt: e.target.value })}
        />
        <TextField
          label="Closes"
          type="datetime-local"
          value={s.endsAt}
          onChange={(e) => setS({ ...s, endsAt: e.target.value })}
        />
      </div>
      <div className="form-actions">
        <Button
          disabled={exam.questionCount === 0}
          onClick={() =>
            run(
              () =>
                examsApi.schedule(
                  exam.id,
                  new Date(s.startsAt).toISOString(),
                  new Date(s.endsAt).toISOString(),
                ),
              'Exam scheduled',
            )
          }
        >
          <Send size={16} /> Schedule and notify students
        </Button>
      </div>
      {exam.questionCount === 0 ? <Alert kind="info">Add questions first.</Alert> : null}
      <div className="mt">
        <Button
          variant="ghost"
          onClick={() => run(() => examsApi.deleteExam(exam.id).then(() => history.back()), 'Exam deleted')}
        >
          <Trash2 size={14} /> Delete this draft
        </Button>
      </div>
    </Card>
  )
}
