import {
  Award,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Flag,
  Send,
  Timer,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Modal } from '../../../components/Modal'
import { ProgressRing } from '../../../components/charts'
import { Stagger, StaggerItem } from '../../../components/motion'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader } from '../../../components/ui'
import { formatDateTime, humanize } from '../../../lib/format'
import { celebrate, notify } from '../../../lib/notify'
import { ApiError } from '../../../lib/api'
import { errorMessage, useApi } from '../../../lib/useApi'
import { examsApi, relTime, typeLabel, type Attempt, type AttemptQuestion, type StudentExam } from '../api'

/** Student: open, upcoming and past exams of their courses. */
export function StudentExamsPage() {
  const state = useApi(() => examsApi.studentExams(), [])
  return (
    <>
      <PageHeader
        title="My exams"
        subtitle="Exams from your courses. The timer starts when you press Start, and your answers save automatically."
      />
      <Loader state={state}>
        {(exams) => {
          if (exams.length === 0)
            return (
              <Card>
                <EmptyState title="No exams yet" icon={ClipboardList}>
                  When your lecturer schedules an exam, it appears here and you get a notification.
                </EmptyState>
              </Card>
            )
          const groups: [string, StudentExam[]][] = [
            ['Open now', exams.filter((e) => e.phase === 'OPEN' && e.status === 'SCHEDULED')],
            ['Upcoming', exams.filter((e) => e.phase === 'UPCOMING' && e.status === 'SCHEDULED')],
            ['Finished', exams.filter((e) => e.phase === 'CLOSED' || (e.phase === 'OPEN' && !e.canStart))],
            ['Cancelled', exams.filter((e) => e.status === 'CANCELLED')],
          ]
          return (
            <div className="stack">
              {groups
                .filter(([, l]) => l.length)
                .map(([title, list]) => (
                  <Card key={title} title={title}>
                    <Stagger className="grid-3">
                      {list.map((e) => (
                        <StaggerItem key={e.id}>
                          <ExamCard e={e} />
                        </StaggerItem>
                      ))}
                    </Stagger>
                  </Card>
                ))}
            </div>
          )
        }}
      </Loader>
    </>
  )
}

function ExamCard({ e }: { e: StudentExam }) {
  const open = e.status === 'SCHEDULED' && e.phase === 'OPEN' && e.canStart
  return (
    <div className={`exam-card${open ? ' open' : ''}`}>
      <div className="row-between">
        <Badge value={e.status === 'CANCELLED' ? 'CANCELLED' : (e.phase ?? e.status)} />
        <span className="small muted">{humanize(e.examType)}</span>
      </div>
      <strong>{e.title}</strong>
      <span className="small muted">{e.courseTitle}</span>
      <div className="meta">
        <span>
          <Clock size={14} /> {e.durationMinutes} min
        </span>
        <span>{e.questionCount} questions</span>
        <span>{e.totalMarks} marks</span>
      </div>
      {e.startsAt ? (
        <span className="small">
          <CalendarClock size={14} /> {formatDateTime(e.startsAt)}{' '}
          {e.phase === 'UPCOMING' ? `(${relTime(e.startsAt)})` : ''}
        </span>
      ) : null}
      {e.status === 'CANCELLED' ? (
        <span className="small" style={{ color: 'var(--red)' }}>
          Cancelled: {e.cancelReason}
        </span>
      ) : null}
      <span className="small muted">
        Attempts used: {e.attemptsUsed} / {e.allowedAttempts}
      </span>
      {open ? (
        <Link className="btn btn-primary" to={`/student/exams/${e.id}/take`}>
          {e.activeAttemptId ? 'Resume exam' : 'Start exam'}
        </Link>
      ) : null}
      {e.resultId ? (
        <Link className="btn btn-secondary" to={`/student/results/${e.resultId}`}>
          <Award size={15} /> See result
        </Link>
      ) : null}
    </div>
  )
}

/** Typing is saved 1.2 s after the last key press (one timer per question). */
const saveTimers = new Map<string, number>()

type Save = 'idle' | 'saving' | 'saved' | 'error'

/** Student: the online exam. The server owns the clock: the page only shows expiresAt − serverNow. */
export function TakeExamPage() {
  const examId = Number(useParams().examId)
  const exam = useApi(() => examsApi.studentExam(examId), [examId])
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (exam.data?.activeAttemptId && !attempt)
      examsApi
        .attempt(exam.data.activeAttemptId)
        .then(setAttempt)
        .catch((e) => notify.error(errorMessage(e)))
  }, [exam.data, attempt])

  const start = async () => {
    setBusy(true)
    try {
      setAttempt(await examsApi.start(examId))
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

function ExamRunner({ attempt, onClosed }: { attempt: Attempt; onClosed: (a: Attempt) => void }) {
  // Difference between the server clock and this computer's clock, measured once.
  const [offset] = useState(() => new Date(attempt.serverNow).getTime() - Date.now())
  const [now, setNow] = useState(() => Date.now() + offset)
  const [questions, setQuestions] = useState<AttemptQuestion[]>(attempt.questions)
  const [index, setIndex] = useState(0)
  const [save, setSave] = useState<Save>('idle')
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const closing = useRef(false)
  const navigate = useNavigate()
  const q = questions[index]
  const left = Math.max(0, new Date(attempt.expiresAt).getTime() - now)

  const finish = useCallback(async () => {
    if (closing.current) return
    closing.current = true
    setSubmitting(true)
    try {
      await examsApi.submit(attempt.id)
    } catch {
      /* the server auto-submits anyway */
    }
    onClosed(await examsApi.attempt(attempt.id))
  }, [attempt.id, onClosed])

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

  // Integrity signals (VIEW, FOCUS_LOST, FOCUS_BACK). The server decides what they mean.
  const sendEvent = useCallback(
    (type: string, questionId?: number) => {
      examsApi.events(attempt.id, [{ type, questionId, at: new Date().toISOString() }]).catch(() => {})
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

  const put = async (questionId: number, body: { optionId?: number; text?: string; flagged?: boolean }) => {
    setSave('saving')
    try {
      await examsApi.saveAnswer(attempt.id, questionId, body)
      setSave('saved')
    } catch (e) {
      setSave('error')
      if (e instanceof ApiError && e.code === 'attempt_closed') {
        notify.info('This attempt is closed.')
        onClosed(await examsApi.attempt(attempt.id))
      } else notify.error(errorMessage(e))
    }
  }
  const answer = (patch: { optionId?: number; text?: string }, debounce = false) => {
    setQuestions(
      questions.map((x) => (x.questionId === q.questionId ? { ...x, answer: { ...x.answer, ...patch } } : x)),
    )
    const key = `${attempt.id}:${q.questionId}`
    window.clearTimeout(saveTimers.get(key))
    if (debounce) {
      setSave('saving')
      saveTimers.set(
        key,
        window.setTimeout(() => put(q.questionId, patch), 1200),
      )
    } else void put(q.questionId, patch)
  }
  const flag = () => {
    setQuestions(questions.map((x) => (x.questionId === q.questionId ? { ...x, flagged: !x.flagged } : x)))
    void put(q.questionId, { flagged: !q.flagged })
  }
  const answered = (x: AttemptQuestion) => !!(x.answer?.optionId || x.answer?.text?.trim())
  const unanswered = questions.filter((x) => !answered(x)).length
  const mm = Math.floor(left / 60000),
    ss = Math.floor((left % 60000) / 1000)

  return (
    <>
      <PageHeader
        title={attempt.examTitle}
        subtitle={`Question ${index + 1} of ${questions.length}`}
        actions={
          <Button variant="ghost" onClick={() => navigate('/student/exams')}>
            Leave (timer keeps running)
          </Button>
        }
      />
      <div className="exam-layout">
        <Card>
          <div className="stack">
            <div className="row-between">
              <span>
                <span className="q-num">Q{index + 1}.</span>{' '}
                <span className="small muted">
                  {typeLabel(q.type)} · {q.marks} marks
                </span>
              </span>
              <Button className="btn-sm" variant={q.flagged ? 'secondary' : 'ghost'} onClick={flag}>
                <Flag size={14} /> {q.flagged ? 'Flagged' : 'Flag for review'}
              </Button>
            </div>
            <div className="pre-wrap" style={{ fontSize: '1.05rem' }}>
              {q.text}
            </div>
            {q.type === 'MCQ'
              ? q.options?.map((o, i) => (
                  <label key={o.id} className={`option${q.answer?.optionId === o.id ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      name={`q${q.questionId}`}
                      checked={q.answer?.optionId === o.id}
                      onChange={() => answer({ optionId: o.id })}
                    />
                    <strong>{String.fromCharCode(65 + i)}.</strong> {o.text}
                  </label>
                ))
              : null}
            {q.type === 'TRUE_FALSE'
              ? ['TRUE', 'FALSE'].map((v) => (
                  <label key={v} className={`option${q.answer?.text === v ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      name={`q${q.questionId}`}
                      checked={q.answer?.text === v}
                      onChange={() => answer({ text: v })}
                    />{' '}
                    {v === 'TRUE' ? 'True' : 'False'}
                  </label>
                ))
              : null}
            {q.type === 'FILL_BLANK' ? (
              <input
                className="input"
                placeholder="Your answer"
                maxLength={200}
                value={q.answer?.text ?? ''}
                onChange={(e) => answer({ text: e.target.value }, true)}
              />
            ) : null}
            {q.type === 'SHORT_ANSWER' || q.type === 'STRUCTURED' || q.type === 'ESSAY' ? (
              <textarea
                className="answer-box"
                placeholder="Write your answer"
                maxLength={10000}
                rows={q.type === 'ESSAY' ? 12 : 6}
                value={q.answer?.text ?? ''}
                onChange={(e) => answer({ text: e.target.value }, true)}
              />
            ) : null}
            <div className="row-between">
              <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                Previous
              </Button>
              <span className="save-state">
                {save === 'saving'
                  ? 'Saving…'
                  : save === 'saved'
                    ? 'All answers saved'
                    : save === 'error'
                      ? 'Not saved, check your connection'
                      : ''}
              </span>
              {index < questions.length - 1 ? (
                <Button onClick={() => setIndex(index + 1)}>Next</Button>
              ) : (
                <Button onClick={() => setConfirming(true)}>
                  <Send size={16} /> Finish
                </Button>
              )}
            </div>
          </div>
        </Card>
        <div className="stack">
          <Card title="Time left" icon={Timer}>
            <div className={`exam-timer${left < 60000 ? ' low' : ''}`} role="timer" aria-live="off">
              {String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}
            </div>
          </Card>
          <Card title="Questions">
            <div className="navigator">
              {questions.map((x, i) => (
                <button
                  key={x.questionId}
                  type="button"
                  aria-label={`Question ${i + 1}`}
                  className={`${answered(x) ? 'answered' : ''} ${x.flagged ? 'flagged' : ''} ${i === index ? 'current' : ''}`}
                  onClick={() => setIndex(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="small muted mt">
              {questions.length - unanswered} answered · {questions.filter((x) => x.flagged).length} flagged
            </p>
            <Button className="mt" onClick={() => setConfirming(true)}>
              <Send size={16} /> Submit exam
            </Button>
          </Card>
        </div>
      </div>
      <Modal open={confirming} title="Submit your exam?" onClose={() => setConfirming(false)}>
        <div className="stack">
          {unanswered > 0 ? (
            <Alert kind="warning">
              You have {unanswered} unanswered question{unanswered > 1 ? 's' : ''}.
            </Alert>
          ) : (
            <Alert kind="success">You answered every question.</Alert>
          )}
          <p>After submitting you cannot change your answers.</p>
          <div className="row">
            <Button loading={submitting} onClick={finish}>
              Yes, submit
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep working
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

function Submitted({ attempt }: { attempt: Attempt }) {
  useEffect(() => {
    celebrate()
  }, [])
  return (
    <>
      <PageHeader title={attempt.examTitle} />
      <Card>
        <EmptyState
          title={
            attempt.status === 'AUTO_SUBMITTED' ? 'Time is up: your answers were submitted' : 'Exam submitted'
          }
          icon={CheckCircle2}
        >
          Submitted {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : ''}. Your lecturer will
          release the result after marking; you will get a notification.
        </EmptyState>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-secondary" to="/student/exams">
            Back to my exams
          </Link>
        </div>
      </Card>
    </>
  )
}

/** Student: released results only. */
export function ResultsPage() {
  const state = useApi(examsApi.myResults, [])
  return (
    <>
      <PageHeader
        title="Results & feedback"
        subtitle="Results appear here once your lecturer has marked and released them."
      />
      <Loader state={state}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No results yet" icon={Award}>
                After you sit an exam and the lecturer releases it, your marks and feedback appear here.
              </EmptyState>
            </Card>
          ) : (
            <Card>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Course</th>
                      <th>Score</th>
                      <th>%</th>
                      <th>Released</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.examTitle}</strong>
                        </td>
                        <td>{r.courseTitle}</td>
                        <td>
                          {r.score} / {r.totalMarks}
                        </td>
                        <td>
                          {r.percentage}%{' '}
                          {r.passed === true ? (
                            <Badge value="APPROVED" label="Pass" />
                          ) : r.passed === false ? (
                            <Badge value="REJECTED" label="Not yet" />
                          ) : null}
                        </td>
                        <td className="small">{formatDateTime(r.releasedAt)}</td>
                        <td>
                          <Link className="btn btn-secondary btn-sm" to={`/student/results/${r.id}`}>
                            Feedback
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        }
      </Loader>
    </>
  )
}

export function ResultDetailPage() {
  const id = Number(useParams().resultId)
  const state = useApi(() => examsApi.myResult(id), [id])
  return (
    <Loader state={state}>
      {(r) => (
        <>
          <PageHeader
            title={r.examTitle}
            subtitle={`${r.courseTitle} · released ${formatDateTime(r.releasedAt)}`}
            actions={
              <Link className="btn btn-secondary" to="/student/results">
                All results
              </Link>
            }
          />
          <div className="stack">
            <Card>
              <div className="row" style={{ gap: '2rem' }}>
                <ProgressRing value={Number(r.percentage)} label="score" />
                <div className="stack-sm">
                  <span className="big-number">
                    {r.score} / {r.totalMarks}
                  </span>
                  {r.passed != null ? (
                    <span>
                      {r.passed ? (
                        <Badge value="APPROVED" label="Passed" />
                      ) : (
                        <Badge value="REJECTED" label="Not passed yet" />
                      )}
                    </span>
                  ) : null}
                  <span className="small muted">
                    {r.objectiveCorrect} objective answers correct, {r.objectiveIncorrect} incorrect
                  </span>
                  {r.feedback ? (
                    <span>
                      <strong>Lecturer:</strong> {r.feedback}
                    </span>
                  ) : null}
                </div>
              </div>
            </Card>
            {r.questions.map((q) => (
              <div
                key={q.questionId}
                className={`question${q.isCorrect === true ? ' correct' : q.isCorrect === false ? ' wrong' : ''}`}
              >
                <div className="row-between">
                  <span>
                    <span className="q-num">Q{q.orderNo}.</span>{' '}
                    <span className="small muted">
                      {typeLabel(q.type)} · {q.topicName}
                    </span>
                  </span>
                  <strong>
                    {q.marksAwarded} / {q.maxMarks}
                  </strong>
                </div>
                <div className="pre-wrap">{q.text}</div>
                <div className="small row">
                  {q.isCorrect === true ? (
                    <CheckCircle2 size={14} color="var(--green)" />
                  ) : q.isCorrect === false ? (
                    <XCircle size={14} color="var(--red)" />
                  ) : null}
                  Your answer:{' '}
                  {q.yourAnswer ? (
                    <strong className="pre-wrap">{q.yourAnswer}</strong>
                  ) : (
                    <em className="muted">no answer</em>
                  )}
                </div>
                {q.correctAnswer && q.isCorrect === false ? (
                  <div className="small">
                    Correct answer: <strong>{q.correctAnswer}</strong>
                  </div>
                ) : null}
                {q.explanation ? <div className="small muted">{q.explanation}</div> : null}
                {q.feedback ? (
                  <div className="small">
                    <strong>Feedback:</strong> {q.feedback}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </>
      )}
    </Loader>
  )
}

/** Dashboard widget (student): the next exams. */
export function UpcomingExamsWidget() {
  const state = useApi(() => examsApi.studentExams(), [])
  const list = (state.data ?? [])
    .filter((e) => e.status === 'SCHEDULED' && e.phase !== 'CLOSED' && (e.phase === 'UPCOMING' || e.canStart))
    .slice(0, 4)
  return (
    <Card
      title="Upcoming exams"
      icon={CalendarClock}
      actions={
        <Link to="/student/exams" className="small">
          All exams
        </Link>
      }
    >
      {state.loading && !state.data ? (
        <p className="muted">Loading…</p>
      ) : list.length === 0 ? (
        <p className="muted">No exams coming up.</p>
      ) : (
        <div className="stack-sm">
          {list.map((e) => (
            <Link
              key={e.id}
              to={e.phase === 'OPEN' ? `/student/exams/${e.id}/take` : '/student/exams'}
              className="material"
            >
              <div>
                <strong>{e.title}</strong>
                <div className="small muted">
                  {e.courseTitle} · {e.durationMinutes} min
                </div>
              </div>
              {e.phase === 'OPEN' ? (
                <Badge value="OPEN" label="Open now" />
              ) : (
                <span className="small muted">{relTime(e.startsAt)}</span>
              )}
            </Link>
          ))}
        </div>
      )}
    </Card>
  )
}
