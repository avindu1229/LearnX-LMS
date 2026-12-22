import { CheckCircle2, PenLine, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  SelectField,
  TextArea,
} from '../../../components/ui'
import { formatDateTime } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { examsApi, isObjective, typeLabel, type MarkingView } from '../api'
import { ResultsTab } from './ExamsPage'

/** Lecturer: choose an exam that students have sat, then mark, verify and release. */
export function MarkingPage() {
  const exams = useApi(() => examsApi.myExams('SCHEDULED'), [])
  const [examId, setExamId] = useState(0)
  return (
    <>
      <PageHeader
        title="Marking & results"
        subtitle="Objective questions are marked automatically. Mark the written answers, verify, then release results to students."
      />
      <Loader state={exams}>
        {(list) => {
          const started = list.filter((e) => e.phase !== 'UPCOMING')
          const exam = started.find((e) => e.id === examId) ?? started[0]
          if (!exam)
            return (
              <Card>
                <EmptyState title="Nothing to mark yet" icon={PenLine}>
                  When students sit a scheduled exam, their attempts appear here.
                </EmptyState>
              </Card>
            )
          return (
            <div className="stack">
              <Card>
                <SelectField label="Exam" value={exam.id} onChange={(e) => setExamId(Number(e.target.value))}>
                  {started.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title} · {e.courseTitle}
                    </option>
                  ))}
                </SelectField>
              </Card>
              <ResultsTab key={exam.id} exam={exam} />
            </div>
          )
        }}
      </Loader>
    </>
  )
}

/** Lecturer: mark one student's attempt question by question. */
export function MarkAttemptPage() {
  const id = Number(useParams().attemptId)
  const state = useApi(() => examsApi.marking(id), [id])
  return (
    <Loader state={state}>{(m) => <MarkForm key={m.result?.score} m={m} onSaved={state.reload} />}</Loader>
  )
}

function MarkForm({ m, onSaved }: { m: MarkingView; onSaved: () => void }) {
  const [marks, setMarks] = useState(
    () =>
      Object.fromEntries(
        m.answers.map((a) => [a.questionId, { marks: a.marksAwarded ?? '', feedback: a.feedback ?? '' }]),
      ) as Record<number, { marks: number | ''; feedback: string }>,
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
      const r = await examsApi.saveMarks(m.attempt.id, list, overall || undefined)
      notify.success(`Saved: ${r.score} / ${r.totalMarks}`)
      onSaved()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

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
          <div
            key={a.questionId}
            className={`question${a.needsMarking ? '' : isObjective(a.type) ? (a.marksAwarded === a.maxMarks ? ' correct' : ' wrong') : ''}`}
          >
            <div className="row-between">
              <span>
                <span className="q-num">Q{a.orderNo}.</span>{' '}
                <span className="small muted">
                  {typeLabel(a.type)} · {a.topicName} · {a.maxMarks} marks
                </span>
              </span>
              {a.needsMarking ? (
                <Badge value="PENDING" label="Needs marking" />
              ) : isObjective(a.type) ? (
                <Badge value="AI" label="Auto-marked" />
              ) : null}
            </div>
            <div className="pre-wrap">{a.text}</div>
            <div className="small">
              <strong>Student's answer:</strong>{' '}
              {a.studentAnswer ? (
                <span className="pre-wrap">{a.studentAnswer}</span>
              ) : (
                <em className="muted">No answer</em>
              )}
            </div>
            {a.correctAnswer ? (
              <div className="small row">
                {a.marksAwarded === a.maxMarks ? (
                  <CheckCircle2 size={14} color="var(--green)" />
                ) : (
                  <XCircle size={14} color="var(--red)" />
                )}{' '}
                Correct answer: <strong>{a.correctAnswer}</strong>
              </div>
            ) : null}
            {a.modelAnswer ? <div className="small muted">Marking guide: {a.modelAnswer}</div> : null}
            <div className="row">
              <label className="row small">
                Marks
                <input
                  className="input"
                  style={{ width: 80 }}
                  type="number"
                  min={0}
                  max={a.maxMarks}
                  step={0.5}
                  disabled={released}
                  value={marks[a.questionId].marks}
                  onChange={(e) =>
                    setMarks({
                      ...marks,
                      [a.questionId]: {
                        ...marks[a.questionId],
                        marks: e.target.value === '' ? '' : Number(e.target.value),
                      },
                    })
                  }
                />{' '}
                / {a.maxMarks}
              </label>
              {!isObjective(a.type) ? (
                <input
                  className="input"
                  style={{ flex: 1 }}
                  placeholder="Feedback for the student (optional)"
                  maxLength={2000}
                  disabled={released}
                  value={marks[a.questionId].feedback}
                  onChange={(e) =>
                    setMarks({
                      ...marks,
                      [a.questionId]: { ...marks[a.questionId], feedback: e.target.value },
                    })
                  }
                />
              ) : null}
            </div>
          </div>
        ))}
        <Card>
          <TextArea
            label="Overall feedback"
            rows={2}
            maxLength={2000}
            disabled={released}
            value={overall}
            onChange={(e) => setOverall(e.target.value)}
          />
          <div className="row-between mt">
            <strong>
              Total: {total} / {max}
            </strong>
            <Button loading={busy} disabled={released} onClick={save}>
              Save marks
            </Button>
          </div>
        </Card>
      </div>
    </>
  )
}

/** Dashboard widget (lecturer): exams with answers to mark or results to release. */
export function MarkingQueueWidget() {
  const state = useApi(examsApi.markingQueue, [])
  return (
    <Card
      title="Marking queue"
      icon={PenLine}
      actions={
        <Link to="/lecturer/marking" className="small">
          Open marking
        </Link>
      }
    >
      {state.loading && !state.data ? (
        <p className="muted">Loading…</p>
      ) : !state.data?.length ? (
        <p className="muted">All caught up. Nothing to mark.</p>
      ) : (
        <div className="stack-sm">
          {state.data.map((q) => (
            <Link key={q.examId} to={`/lecturer/exams/${q.examId}`} className="material">
              <div>
                <strong>{q.title}</strong>
                <div className="small muted">
                  {q.courseTitle} · {q.submitted} submitted
                </div>
              </div>
              {q.toMark > 0 ? (
                <Badge value="PENDING" label={`${q.toMark} to mark`} />
              ) : (
                <Badge value="VERIFIED" label={`${q.unreleased} to release`} />
              )}
            </Link>
          ))}
        </div>
      )}
    </Card>
  )
}
