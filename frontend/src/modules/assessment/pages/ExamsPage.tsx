import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCheck,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Modal, Tabs } from '../../../components/Modal'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  SelectField,
  StatCard,
  TextArea,
  TextField,
} from '../../../components/ui'
import { formatDateTime, humanize } from '../../../lib/format'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import {
  examsApi,
  relTime,
  toLocalInput,
  typeLabel,
  type Exam,
  type ExamInput,
  type ExamQuestion,
} from '../api'
import { useCoursePick } from '../components'

const blankExam: ExamInput = {
  title: '',
  examType: 'QUIZ',
  durationMinutes: 30,
  allowedAttempts: 1,
  shuffleQuestions: true,
  shuffleOptions: true,
  passPercentage: 40,
  instructions: '',
}

/** Lecturer: every exam in their courses, with a button to build a new one. */
export function ExamsPage() {
  const list = useApi(() => examsApi.myExams(), [])
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageHeader
        title="Exams"
        subtitle="Build an exam from approved questions, schedule it, then mark and release results."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} /> New exam
          </Button>
        }
      />
      <Loader state={list}>
        {(exams) =>
          exams.length === 0 ? (
            <Card>
              <EmptyState title="No exams yet" icon={CalendarClock}>
                Create your first exam. You will add approved questions from the question bank.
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
                      <th>Status</th>
                      <th>When</th>
                      <th>Questions</th>
                      <th>Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <Link to={`/lecturer/exams/${e.id}`}>
                            <strong>{e.title}</strong>
                          </Link>
                          <div className="small muted">
                            {humanize(e.examType)} · {e.durationMinutes} min
                          </div>
                        </td>
                        <td>{e.courseTitle}</td>
                        <td>
                          <Badge value={e.phase ?? e.status} />
                        </td>
                        <td className="small">
                          {e.startsAt ? (
                            <>
                              {formatDateTime(e.startsAt)}
                              <div className="muted">{relTime(e.startsAt)}</div>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{e.questionCount}</td>
                        <td>{e.totalMarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )
        }
      </Loader>
      <Modal open={creating} title="New exam" onClose={() => setCreating(false)}>
        {creating ? <NewExam /> : null}
      </Modal>
    </>
  )
}

function NewExam() {
  const { cid, picker } = useCoursePick()
  const navigate = useNavigate()
  return (
    <div className="stack">
      {picker}
      <ExamForm
        initial={blankExam}
        label="Create exam"
        onSubmit={async (v) => {
          const e = await examsApi.createExam(cid, v)
          navigate(`/lecturer/exams/${e.id}`)
        }}
      />
    </div>
  )
}

function ExamForm({
  initial,
  label,
  onSubmit,
  disabled,
}: {
  initial: ExamInput
  label: string
  onSubmit: (v: ExamInput) => Promise<void>
  disabled?: boolean
}) {
  const [v, setV] = useState<ExamInput>({
    ...initial,
    instructions: initial.instructions ?? '',
    description: initial.description ?? '',
  })
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmit({
        ...v,
        passPercentage: v.passPercentage === null || Number.isNaN(v.passPercentage) ? null : v.passPercentage,
      })
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <fieldset disabled={disabled} className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
        <TextField
          label="Title"
          required
          minLength={3}
          maxLength={150}
          value={v.title}
          onChange={(e) => setV({ ...v, title: e.target.value })}
        />
        <div className="form-row">
          <SelectField
            label="Type"
            value={v.examType}
            onChange={(e) => setV({ ...v, examType: e.target.value as ExamInput['examType'] })}
          >
            <option value="QUIZ">Quiz</option>
            <option value="MIDTERM">Midterm</option>
            <option value="FINAL">Final</option>
            <option value="MOCK">Mock</option>
          </SelectField>
          <TextField
            label="Duration (minutes)"
            type="number"
            min={1}
            max={300}
            value={v.durationMinutes}
            onChange={(e) => setV({ ...v, durationMinutes: Number(e.target.value) })}
          />
          <TextField
            label="Attempts allowed"
            type="number"
            min={1}
            max={5}
            value={v.allowedAttempts}
            onChange={(e) => setV({ ...v, allowedAttempts: Number(e.target.value) })}
          />
          <TextField
            label="Pass mark (%)"
            type="number"
            min={0}
            max={100}
            value={v.passPercentage ?? ''}
            onChange={(e) =>
              setV({ ...v, passPercentage: e.target.value === '' ? null : Number(e.target.value) })
            }
          />
        </div>
        <div className="row">
          <label className="row small">
            <input
              type="checkbox"
              checked={v.shuffleQuestions}
              onChange={(e) => setV({ ...v, shuffleQuestions: e.target.checked })}
            />{' '}
            Shuffle questions for each student
          </label>
          <label className="row small">
            <input
              type="checkbox"
              checked={v.shuffleOptions}
              onChange={(e) => setV({ ...v, shuffleOptions: e.target.checked })}
            />{' '}
            Shuffle answer options
          </label>
        </div>
        <TextArea
          label="Instructions for students"
          rows={3}
          maxLength={4000}
          value={v.instructions}
          onChange={(e) => setV({ ...v, instructions: e.target.value })}
        />
        <div className="form-actions">
          <Button loading={busy}>{label}</Button>
        </div>
      </fieldset>
    </form>
  )
}

type Tab = 'details' | 'questions' | 'schedule' | 'results' | 'integrity'

/** Lecturer: one exam. Details → Questions → Schedule, then Results and Integrity after students sit it. */
export function ExamBuilderPage() {
  const id = Number(useParams().examId)
  const state = useApi(() => examsApi.exam(id), [id])
  const [tab, setTab] = useState<Tab>('details')
  return (
    <Loader state={state}>
      {({ exam, questions }) => (
        <>
          <PageHeader
            title={exam.title}
            subtitle={
              <>
                {exam.courseTitle} · {humanize(exam.examType)} · {exam.durationMinutes} min ·{' '}
                <Badge value={exam.phase ?? exam.status} />
              </>
            }
            actions={
              <Link className="btn btn-secondary" to="/lecturer/exams">
                All exams
              </Link>
            }
          />
          {exam.status === 'CANCELLED' ? <Alert kind="warning">Cancelled: {exam.cancelReason}</Alert> : null}
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'details', label: 'Details' },
              { value: 'questions', label: `Questions (${exam.questionCount})` },
              { value: 'schedule', label: 'Schedule' },
              { value: 'results', label: 'Results' },
              { value: 'integrity', label: 'Integrity' },
            ]}
          />
          <div className="mt">
            {tab === 'details' ? (
              <Card>
                {exam.status !== 'DRAFT' ? (
                  <Alert kind="info">
                    A scheduled exam cannot be changed. Unschedule it first (only before it starts).
                  </Alert>
                ) : null}
                <ExamForm
                  initial={exam}
                  label="Save details"
                  disabled={exam.status !== 'DRAFT'}
                  onSubmit={async (v) => {
                    await examsApi.updateExam(id, v)
                    notify.success('Saved')
                    state.reload()
                  }}
                />
              </Card>
            ) : null}
            {tab === 'questions' ? (
              <QuestionsTab exam={exam} questions={questions} onChange={state.reload} />
            ) : null}
            {tab === 'schedule' ? <ScheduleTab exam={exam} onChange={state.reload} /> : null}
            {tab === 'results' ? <ResultsTab exam={exam} /> : null}
            {tab === 'integrity' ? <IntegrityTab examId={id} /> : null}
          </div>
        </>
      )}
    </Loader>
  )
}

function QuestionsTab({
  exam,
  questions,
  onChange,
}: {
  exam: Exam
  questions: ExamQuestion[]
  onChange: () => void
}) {
  const draft = exam.status === 'DRAFT'
  const [picking, setPicking] = useState(false)
  const bank = useApi(
    () => (picking ? examsApi.questions(exam.courseId, { status: 'APPROVED' }) : Promise.resolve(null)),
    [picking],
  )
  const [auto, setAuto] = useState({ count: 10, EASY: 40, MEDIUM: 40, HARD: 20 })
  const save = async (list: { questionId: number; marks?: number }[]) => {
    try {
      await examsApi.setExamQuestions(exam.id, list)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const current = questions.map((q) => ({ questionId: q.questionId, marks: q.marks }))
  const move = (i: number, d: number) => {
    const l = [...current]
    ;[l[i], l[i + d]] = [l[i + d], l[i]]
    void save(l)
  }
  const autoPick = async () => {
    try {
      const r = await examsApi.suggest(exam.id, {
        count: auto.count,
        distribution: { EASY: auto.EASY, MEDIUM: auto.MEDIUM, HARD: auto.HARD },
      })
      const have = new Set(current.map((c) => c.questionId))
      await save([
        ...current,
        ...r.questions.filter((q) => !have.has(q.id)).map((q) => ({ questionId: q.id })),
      ])
      const short = Object.entries(r.shortBy).filter(([, n]) => n > 0)
      notify.success(
        `Added ${r.questions.length} questions${short.length ? `; not enough ${short.map(([k, n]) => `${k.toLowerCase()} (${n} short)`).join(', ')}` : ''}`,
      )
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <div className="stack">
      <Card
        title={`Questions · ${exam.totalMarks} marks in total`}
        actions={
          draft ? (
            <Button className="btn-sm" onClick={() => setPicking(true)}>
              <Plus size={14} /> Add from bank
            </Button>
          ) : null
        }
      >
        {questions.length === 0 ? (
          <EmptyState title="No questions yet">
            Add approved questions from the question bank, or auto-pick below.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Question</th>
                  <th>Type</th>
                  <th>Difficulty</th>
                  <th>Marks</th>
                  {draft ? <th /> : null}
                </tr>
              </thead>
              <tbody>
                {questions.map((q, i) => (
                  <tr key={q.questionId}>
                    <td>{q.orderNo}</td>
                    <td>
                      {q.text}
                      <div className="small muted">{q.topicName}</div>
                    </td>
                    <td>{typeLabel(q.type)}</td>
                    <td>
                      <Badge value={q.difficulty} />
                    </td>
                    <td>
                      {draft ? (
                        <input
                          className="input"
                          style={{ width: 70 }}
                          type="number"
                          min={0.5}
                          max={100}
                          step={0.5}
                          defaultValue={q.marks}
                          onBlur={(e) =>
                            Number(e.target.value) !== q.marks &&
                            save(
                              current.map((c) =>
                                c.questionId === q.questionId ? { ...c, marks: Number(e.target.value) } : c,
                              ),
                            )
                          }
                        />
                      ) : (
                        q.marks
                      )}
                    </td>
                    {draft ? (
                      <td className="row">
                        <Button
                          className="btn-sm"
                          variant="ghost"
                          disabled={i === 0}
                          aria-label="Move up"
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp size={14} />
                        </Button>
                        <Button
                          className="btn-sm"
                          variant="ghost"
                          disabled={i === questions.length - 1}
                          aria-label="Move down"
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown size={14} />
                        </Button>
                        <Button
                          className="btn-sm"
                          variant="ghost"
                          aria-label="Remove"
                          onClick={() => save(current.filter((c) => c.questionId !== q.questionId))}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {draft ? (
        <Card title="Auto-pick by difficulty" icon={Wand2}>
          <div className="form-row">
            <TextField
              label="How many"
              type="number"
              min={1}
              max={100}
              value={auto.count}
              onChange={(e) => setAuto({ ...auto, count: Number(e.target.value) })}
            />
            <TextField
              label="Easy %"
              type="number"
              value={auto.EASY}
              onChange={(e) => setAuto({ ...auto, EASY: Number(e.target.value) })}
            />
            <TextField
              label="Medium %"
              type="number"
              value={auto.MEDIUM}
              onChange={(e) => setAuto({ ...auto, MEDIUM: Number(e.target.value) })}
            />
            <TextField
              label="Hard %"
              type="number"
              value={auto.HARD}
              onChange={(e) => setAuto({ ...auto, HARD: Number(e.target.value) })}
            />
          </div>
          <div className="form-actions">
            <Button
              variant="secondary"
              disabled={auto.EASY + auto.MEDIUM + auto.HARD !== 100}
              onClick={autoPick}
            >
              <Wand2 size={16} /> Pick random approved questions
            </Button>
          </div>
        </Card>
      ) : null}
      <Modal open={picking} wide title="Approved questions" onClose={() => setPicking(false)}>
        <Loader state={bank}>
          {(p) =>
            !p ? null : p.items.length === 0 ? (
              <EmptyState title="No approved questions">
                Approve questions in the <Link to="/lecturer/questions">question bank</Link> first.
              </EmptyState>
            ) : (
              <div className="stack-sm">
                {p.items.map((q) => {
                  const added = current.some((c) => c.questionId === q.id)
                  return (
                    <div key={q.id} className="material">
                      <div>
                        <div>{q.text}</div>
                        <div className="small muted">
                          {typeLabel(q.type)} · {q.difficulty.toLowerCase()} · {q.marks} marks · {q.topicName}
                        </div>
                      </div>
                      <Button
                        className="btn-sm"
                        variant={added ? 'ghost' : 'secondary'}
                        disabled={added}
                        onClick={() => save([...current, { questionId: q.id }])}
                      >
                        {added ? 'Added' : 'Add'}
                      </Button>
                    </div>
                  )
                })}
              </div>
            )
          }
        </Loader>
      </Modal>
    </div>
  )
}

function ScheduleTab({ exam, onChange }: { exam: Exam; onChange: () => void }) {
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
          <TextField
            label="Reason for cancelling"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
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

export function ResultsTab({ exam }: { exam: Exam }) {
  const results = useApi(() => examsApi.results(exam.id), [exam.id])
  const attempts = useApi(() => examsApi.attempts(exam.id), [exam.id])
  const act = async (fn: () => Promise<{ verified?: number; skipped?: number; released?: number }>) => {
    try {
      const r = await fn()
      if (r.released !== undefined) {
        notify.success(`${r.released} results released to students`)
        if (r.released) celebrate()
      } else notify.success(`${r.verified} verified${r.skipped ? `, ${r.skipped} still need marking` : ''}`)
      results.reload()
      attempts.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <div className="stack">
      <Loader state={results}>
        {(r) => (
          <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
            <StatCard label="Submitted" value={r.stats.submitted} />
            <StatCard label="Average" value={r.stats.average} suffix="%" tone="amber" />
            <StatCard label="Highest" value={r.stats.highest} suffix="%" tone="green" />
            <StatCard
              label="Pass rate"
              value={r.stats.passRate ?? '—'}
              suffix={r.stats.passRate == null ? '' : '%'}
              tone="sky"
            />
          </div>
        )}
      </Loader>
      <Card
        title="Students' attempts"
        actions={
          <>
            <Button
              className="btn-sm"
              variant="secondary"
              onClick={() => act(() => examsApi.verify(exam.id))}
            >
              <CheckCheck size={14} /> Verify marked results
            </Button>
            <Button className="btn-sm" onClick={() => act(() => examsApi.release(exam.id))}>
              <Sparkles size={14} /> Release verified results
            </Button>
          </>
        }
      >
        <Loader state={attempts}>
          {(list) =>
            list.length === 0 ? (
              <p className="muted">Nobody has sat this exam yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Status</th>
                      <th>Score</th>
                      <th>To mark</th>
                      <th>Result</th>
                      <th>Integrity</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a.attemptId}>
                        <td>
                          {a.student.fullName}
                          <div className="small muted">{a.student.studentNumber}</div>
                        </td>
                        <td>
                          <Badge value={a.status} />
                        </td>
                        <td>
                          {a.score ?? a.autoScore} / {exam.totalMarks}
                        </td>
                        <td>
                          {a.pendingManual > 0 ? (
                            <Badge value="PENDING" label={`${a.pendingManual} answers`} />
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{a.resultStatus ? <Badge value={a.resultStatus} /> : '—'}</td>
                        <td>
                          <Badge
                            value={a.integrityLevel}
                            label={a.integrityLevel === 'NORMAL' ? 'Normal' : 'Review recommended'}
                          />
                        </td>
                        <td>
                          {a.status !== 'IN_PROGRESS' ? (
                            <Link
                              className="btn btn-secondary btn-sm"
                              to={`/lecturer/marking/${a.attemptId}`}
                            >
                              Mark
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loader>
      </Card>
    </div>
  )
}

function IntegrityTab({ examId }: { examId: number }) {
  const state = useApi(() => examsApi.integrity(examId), [examId])
  return (
    <Card title="Exam integrity" icon={ShieldAlert}>
      <p className="muted small">
        Signals from the exam page: leaving the window, changing answers many times, answering very fast.
        "Review recommended" means a human should look; it never means the student cheated.
      </p>
      <Loader state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="muted">No attempts yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Left window</th>
                    <th>Answer changes</th>
                    <th>Very fast answers</th>
                    <th>Long pauses</th>
                    <th>Level</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.attemptId}>
                      <td>{r.student.fullName}</td>
                      <td>{r.focusLosses}</td>
                      <td>{r.answerChanges}</td>
                      <td>{r.fastAnswers}</td>
                      <td>{r.longPauses}</td>
                      <td>
                        <Badge
                          value={r.level}
                          label={r.level === 'NORMAL' ? 'Normal' : 'Review recommended'}
                        />
                        {r.reasons.length ? <div className="small muted">{r.reasons.join('; ')}</div> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Loader>
    </Card>
  )
}
