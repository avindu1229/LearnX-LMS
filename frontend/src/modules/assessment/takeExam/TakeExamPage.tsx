import { ClipboardList, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { humanize } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type Attempt, takeExamApi } from '../api/takeExamApi'
import { ExamRunner } from './ExamRunner'
import { Submitted } from './SubmittedPage'

/** Student: the online exam. The server owns the clock: the page only shows expiresAt − serverNow. */
export function TakeExamPage() {
  const examId = Number(useParams().examId)
  const exam = useApi(() => takeExamApi.studentExam(examId), [examId])
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (exam.data?.activeAttemptId && !attempt)
      takeExamApi
        .attempt(exam.data.activeAttemptId)
        .then(setAttempt)
        .catch((e) => notify.error(errorMessage(e)))
  }, [exam.data, attempt])

  const start = async () => {
    setBusy(true)
    try {
      setAttempt(await takeExamApi.start(examId))
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (attempt && attempt.status === 'IN_PROGRESS')
    return <ExamRunner attempt={attempt} onClosed={setAttempt} />
  if (attempt) return <Submitted attempt={attempt} />
  return (
    <Loader state={exam}>
      {(e) => (
        <>
          <PageHeader
            title={e.title}
            subtitle={`${e.courseTitle} · ${humanize(e.examType)}`}
            actions={
              <Link className="btn btn-secondary" to="/student/exams">
                Back
              </Link>
            }
          />
          <Card title="Before you start" icon={ClipboardList}>
            <div className="meta">
              <span>
                <Timer size={14} /> {e.durationMinutes} minutes
              </span>
              <span>{e.questionCount} questions</span>
              <span>{e.totalMarks} marks</span>
              <span>
                Attempts: {e.attemptsUsed} / {e.allowedAttempts}
              </span>
            </div>
            {e.instructions ? <p className="pre-wrap">{e.instructions}</p> : null}
            <ul className="small muted">
              <li>The timer starts when you press Start and keeps running if you close the page.</li>
              <li>Answers save automatically. When time is up, your saved answers are submitted for you.</li>
              <li>Stay on this page: leaving the window is recorded for your lecturer.</li>
            </ul>
            {e.canStart ? (
              <Button loading={busy} onClick={start}>
                {e.activeAttemptId ? 'Resume' : 'Start exam'}
              </Button>
            ) : (
              <Alert kind="info">This exam is not open for you right now.</Alert>
            )}
          </Card>
        </>
      )}
    </Loader>
  )
}
