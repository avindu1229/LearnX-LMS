import { CalendarCheck, CheckCircle2, Circle, Gauge, Send, Sparkles, Target } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { AiText } from '../../components/Modal'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  SelectField,
  TextField,
} from '../../components/ui'
import { formatDate, formatDateTime } from '../../lib/format'
import { celebrate, notify } from '../../lib/notify'
import { errorMessage, useApi } from '../../lib/useApi'
import { coursesApi } from '../courses/api'
import { analyticsApi, type StudyPlan } from './api'
import { PriorityBadge, ReadinessRing, TopicList } from './parts'

/** Student: the next action and a day-by-day study plan built from weak topics and the next exam. */
export function StudyPlanPage() {
  const next = useApi(analyticsApi.nextAction, [])
  const plan = useApi(analyticsApi.studyPlan, [])
  const [building, setBuilding] = useState(false)
  return (
    <>
      <PageHeader
        title="Study plan"
        subtitle="A plan made from your weak topics and your next exam. Tick tasks off as you go."
      />
      <div className="stack">
        <Card title="What should I study now?" icon={Target}>
          <Loader state={next}>
            {({ action }) =>
              !action ? (
                <p className="muted">Nothing urgent. Keep practising, or build a plan below.</p>
              ) : (
                <div className="study-now">
                  <div className="row">
                    <PriorityBadge priority={action.priority} />
                    {action.percentage != null ? (
                      <span className="small muted">Now at {action.percentage}%</span>
                    ) : null}
                  </div>
                  <h3>{action.topicName}</h3>
                  {action.reasons.map((r) => (
                    <p key={r}>{r}</p>
                  ))}
                  <div className="row">
                    {action.steps.map((s, i) => (
                      <Link
                        key={s.kind}
                        to={s.link}
                        className={`btn ${i === 0 ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                      >
                        {s.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )
            }
          </Loader>
        </Card>
        <Loader state={plan}>
          {({ plan: p }) =>
            p && !building ? (
              <PlanView
                plan={p}
                onChange={(np) => plan.setData({ plan: np })}
                onNew={() => setBuilding(true)}
              />
            ) : (
              <NewPlan
                onCreated={(np) => {
                  plan.setData({ plan: np })
                  setBuilding(false)
                }}
              />
            )
          }
        </Loader>
      </div>
    </>
  )
}

function NewPlan({ onCreated }: { onCreated: (p: StudyPlan) => void }) {
  const courses = useApi(coursesApi.mine, [])
  const exams = useApi(analyticsApi.upcomingExams, [])
  const [v, setV] = useState({ target: '', days: 7, minutesPerDay: 60 })
  const [busy, setBusy] = useState(false)
  const target =
    v.target ||
    (exams.data?.[0] ? `exam:${exams.data[0].id}` : courses.data?.[0] ? `course:${courses.data[0].id}` : '')
  const create = async () => {
    const [kind, id] = target.split(':')
    setBusy(true)
    try {
      onCreated(
        await analyticsApi.createStudyPlan({
          [kind === 'exam' ? 'examId' : 'courseId']: Number(id),
          days: v.days,
          minutesPerDay: v.minutesPerDay,
        }),
      )
      notify.success('Your plan is ready')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Build a study plan" icon={CalendarCheck}>
      <div className="form-row">
        <SelectField
          label="Prepare for"
          value={target}
          onChange={(e) => setV({ ...v, target: e.target.value })}
        >
          {(exams.data ?? []).map((e) => (
            <option key={`e${e.id}`} value={`exam:${e.id}`}>
              Exam: {e.title} ({e.startsAt ? formatDate(e.startsAt) : ''})
            </option>
          ))}
          {(courses.data ?? []).map((c) => (
            <option key={`c${c.id}`} value={`course:${c.id}`}>
              Course: {c.title}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Days (3-14)"
          type="number"
          min={3}
          max={14}
          value={v.days}
          onChange={(e) => setV({ ...v, days: Number(e.target.value) })}
        />
        <TextField
          label="Minutes a day"
          type="number"
          min={15}
          max={240}
          step={5}
          value={v.minutesPerDay}
          onChange={(e) => setV({ ...v, minutesPerDay: Number(e.target.value) })}
        />
      </div>
      <div className="form-actions">
        <Button loading={busy} disabled={!target} onClick={create}>
          <CalendarCheck size={16} /> Build my plan
        </Button>
      </div>
    </Card>
  )
}

function PlanView({
  plan,
  onChange,
  onNew,
}: {
  plan: StudyPlan
  onChange: (p: StudyPlan) => void
  onNew: () => void
}) {
  const done = plan.items.filter((i) => i.status === 'DONE').length
  const toggle = async (id: number, status: 'TODO' | 'DONE') => {
    try {
      const p = await analyticsApi.setPlanItem(id, status)
      onChange(p)
      if (p.status === 'COMPLETED') {
        celebrate()
        notify.success('Plan completed!')
      }
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const days = [...new Set(plan.items.map((i) => i.date))]
  const today = new Date().toISOString().slice(0, 10)
  return (
    <Card
      title={plan.courseTitle ? `Your plan · ${plan.courseTitle}` : 'Your plan'}
      icon={CalendarCheck}
      actions={
        <Button className="btn-sm" variant="secondary" onClick={onNew}>
          New plan
        </Button>
      }
    >
      <p>{plan.summary}</p>
      <div className="bar-row">
        <span className="small">
          {done} of {plan.items.length} done
        </span>
        <div className="bar">
          <span
            style={{ width: `${(100 * done) / Math.max(1, plan.items.length)}%`, background: 'var(--green)' }}
          />
        </div>
        <span className="small">{Math.round((100 * done) / Math.max(1, plan.items.length))}%</span>
      </div>
      <div className="stack mt">
        {days.map((d) => (
          <div key={d}>
            <strong className="small">{d === today ? 'Today' : formatDate(d)}</strong>
            <div className="stack-sm">
              {plan.items
                .filter((i) => i.date === d)
                .map((i) => (
                  <div key={i.id} className="material">
                    <button
                      type="button"
                      className="link-btn row"
                      aria-label={i.status === 'DONE' ? 'Mark as not done' : 'Mark as done'}
                      onClick={() => toggle(i.id, i.status === 'DONE' ? 'TODO' : 'DONE')}
                    >
                      {i.status === 'DONE' ? (
                        <CheckCircle2 size={18} color="var(--green)" />
                      ) : (
                        <Circle size={18} />
                      )}
                      <span
                        style={{
                          textDecoration: i.status === 'DONE' ? 'line-through' : undefined,
                          textAlign: 'left',
                        }}
                      >
                        {i.activity}
                      </span>
                    </button>
                    <span className="row small">
                      {i.durationMinutes} min{' '}
                      <Badge
                        value={
                          i.priority === 'HIGH'
                            ? 'REJECTED'
                            : i.priority === 'MEDIUM'
                              ? 'PENDING'
                              : 'ARCHIVED'
                        }
                        label={i.priority.toLowerCase()}
                      />
                      {i.link ? <Link to={i.link}>Open</Link> : null}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Student: how prepared they are for an upcoming exam (transparent formula, not a grade). */
export function ReadinessPage() {
  const exams = useApi(analyticsApi.upcomingExams, [])
  const [examId, setExamId] = useState(0)
  const id = examId || exams.data?.[0]?.id || 0
  const state = useApi(() => (id ? analyticsApi.readiness(id) : Promise.resolve(null)), [id])
  const levelText = { NOT_READY: 'Not ready yet', ALMOST_READY: 'Almost ready', READY: 'Ready' }
  return (
    <>
      <PageHeader
        title="Exam readiness"
        subtitle="How prepared you are for your next exam, from your topic results, recent exams and practice."
      />
      <Loader state={exams}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No upcoming exams" icon={Gauge}>
                When an exam is scheduled in your courses, your readiness appears here.
              </EmptyState>
            </Card>
          ) : (
            <div className="stack">
              <Card>
                <SelectField label="Exam" value={id} onChange={(e) => setExamId(Number(e.target.value))}>
                  {list.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title} · {e.courseTitle} · {e.startsAt ? formatDateTime(e.startsAt) : ''}
                    </option>
                  ))}
                </SelectField>
              </Card>
              <Loader state={state}>
                {(r) =>
                  !r ? null : (
                    <div className="grid-2">
                      <Card title="Readiness" icon={Gauge}>
                        <div className="ready">
                          <ReadinessRing score={Number(r.readiness)} />
                          <div className="stack-sm">
                            <strong style={{ fontSize: '1.2rem' }}>{levelText[r.level]}</strong>
                            <span className="small muted">
                              Topic results: {r.components.topicPerformance ?? '—'}% · Recent exams:{' '}
                              {r.components.recentPerformance ?? '—'}% · Practice:{' '}
                              {r.components.practicePerformance ?? '—'}%
                              {r.components.weakTopicPenalty
                                ? ` · weak topics −${r.components.weakTopicPenalty}`
                                : ''}
                            </span>
                          </div>
                        </div>
                        <ul>
                          {r.advice.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                        <Alert kind="info">{r.note}</Alert>
                      </Card>
                      <Card title="Topics in this exam">
                        {r.topics.length === 0 ? (
                          <p className="muted">No results yet on this exam's topics.</p>
                        ) : (
                          <TopicList topics={r.topics} />
                        )}
                        <div className="row mt">
                          <Link className="btn btn-primary btn-sm" to="/student/study-plan">
                            Build a plan for this exam
                          </Link>
                        </div>
                      </Card>
                    </div>
                  )
                }
              </Loader>
            </div>
          )
        }
      </Loader>
    </>
  )
}

/** Student: ask the AI about your own progress. The AI only gets numbers, topic names and dates. */
export function AssistantPage() {
  const [q, setQ] = useState('')
  const [chat, setChat] = useState<{ q: string; a: string; basedOn: string[] }[]>([])
  const [busy, setBusy] = useState(false)
  const ask = async (question: string) => {
    if (question.trim().length < 3) return
    setBusy(true)
    try {
      const r = await analyticsApi.assistant(question.trim())
      setChat([...chat, { q: question.trim(), a: r.answer, basedOn: r.basedOn }])
      setQ('')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const starters = [
    'How am I doing overall?',
    'Which topic should I focus on this week?',
    'Am I ready for my next exam?',
  ]
  return (
    <>
      <PageHeader
        title="AI academic assistant"
        subtitle="Ask about your own results. The AI sees only your scores, topic names and exam dates, never your name."
      />
      <Card ai title="Ask about your progress" icon={Sparkles}>
        <div className="stack">
          {chat.length === 0 ? (
            <div className="row">
              {starters.map((s) => (
                <Button key={s} className="btn-sm" variant="secondary" onClick={() => ask(s)}>
                  {s}
                </Button>
              ))}
            </div>
          ) : null}
          {chat.map((c, i) => (
            <div key={i} className="stack-sm">
              <div className="msg msg-user">{c.q}</div>
              <div className="msg msg-ai">
                <AiText text={c.a} />
                {c.basedOn.length ? (
                  <div className="small muted mt">Based on: {c.basedOn.join(', ')}</div>
                ) : null}
              </div>
            </div>
          ))}
          {busy ? (
            <div className="msg msg-ai">
              <span className="typing">
                <i />
                <i />
                <i />
              </span>
            </div>
          ) : null}
          <form
            className="chat-input"
            onSubmit={(e) => {
              e.preventDefault()
              void ask(q)
            }}
          >
            <input
              className="input"
              style={{ flex: 1 }}
              placeholder="e.g. Why did my score drop?"
              maxLength={500}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button variant="ai" loading={busy}>
              <Send size={16} /> Ask
            </Button>
          </form>
        </div>
      </Card>
    </>
  )
}
