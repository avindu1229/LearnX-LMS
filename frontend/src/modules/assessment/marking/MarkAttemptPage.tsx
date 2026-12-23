import { Link, useParams } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { markingApi } from '../api/markingApi'
import type { MarkingView } from '../api/markingTypes'
import { AnswerToMark } from './AnswerToMark'
import { FeedbackAndSave } from './FeedbackAndSave'
import { useMarks } from './useMarks'

/** Lecturer: mark one student's attempt question by question. */
export function MarkAttemptPage() {
  const id = Number(useParams().attemptId)
  const state = useApi(() => markingApi.marking(id), [id])
  return (
    <Loader state={state}>{(m) => <MarkForm key={m.result?.score} m={m} onSaved={state.reload} />}</Loader>
  )
}

/** All answers of one student, ready to mark. */
function MarkForm({ m, onSaved }: { m: MarkingView; onSaved: () => void }) {
  const { marks, setMarks, overall, setOverall, busy, released, total, max, save } = useMarks(m, onSaved)

  return (
    <>
      <PageHeader
        title={`Marking: ${m.student.fullName}`}
        subtitle={
          <>
            {m.attempt.examTitle} · {m.student.studentNumber} · submitted{' '}
            {m.attempt.submittedAt ? formatDateTime(m.attempt.submittedAt) : '—'} ·{' '}
            <Badge value={m.attempt.status} />
          </>
        }
        actions={
          <Link className="btn btn-secondary" to={`/lecturer/exams/${m.attempt.examId}`}>
            Back to exam
          </Link>
        }
      />
      {released ? <Alert kind="info">This result is released, so marks can no longer change.</Alert> : null}
      <div className="stack">
        {m.answers.map((a) => (
          <AnswerToMark key={a.questionId} answer={a} released={released} marks={marks} setMarks={setMarks} />
        ))}
        <FeedbackAndSave
          released={released}
          overall={overall}
          setOverall={setOverall}
          total={total}
          max={max}
          busy={busy}
          save={save}
        />
      </div>
    </>
  )
}
