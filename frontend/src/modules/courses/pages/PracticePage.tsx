import { CheckCircle2, ListChecks, Sparkles, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  SelectField,
  TextField,
} from '../../../components/ui'
import { formatDateTime } from '../../../lib/format'
import { celebrate, notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, LANGS, type Difficulty, type Lang, type PracticeResult, type PracticeSet } from '../api'
import { SummaryBox } from '../components/MaterialViewer'

const TYPES = [
  { v: 'MCQ', l: 'Multiple choice' },
  { v: 'TRUE_FALSE', l: 'True / false' },
  { v: 'FILL_BLANK', l: 'Fill the blank' },
  { v: 'SHORT_ANSWER', l: 'Short answer' },
]

/** AI practice questions and topic summaries. The server keeps the answers and marks them. */
export function PracticePage() {
  const [params] = useSearchParams()
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(Number(params.get('course')) || 0)
  const cid = courseId || courses.data?.[0]?.id || 0
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [topicId, setTopicId] = useState(Number(params.get('topic')) || 0)
  const tid = topicId || topics.data?.[0]?.id || 0
  const [opts, setOpts] = useState({
    questionType: 'MCQ',
    difficulty: 'EASY' as Difficulty,
    count: 5,
    language: 'EN' as Lang,
  })
  const [set, setSet] = useState<PracticeSet | null>(null)
  const [busy, setBusy] = useState(false)
  const history = useApi(() => coursesApi.practiceList(), [set?.id])

  const generate = async () => {
    setBusy(true)
    try {
      setSet(await coursesApi.createPractice({ courseId: cid, topicId: tid, ...opts }))
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Practice"
        subtitle="AI writes practice questions from your course materials. Answer them and get instant feedback."
      />
      {courses.data && courses.data.length === 0 ? (
        <Card>
          <EmptyState title="Join a course first" icon={ListChecks} />
        </Card>
      ) : (
        <div className="stack">
          <Card ai title="New practice set" icon={Sparkles}>
            <div className="form-row">
              <SelectField
                label="Course"
                value={cid}
                onChange={(e) => {
                  setCourseId(Number(e.target.value))
                  setTopicId(0)
                }}
              >
                {(courses.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Topic" value={tid} onChange={(e) => setTopicId(Number(e.target.value))}>
                {(topics.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Question type"
                value={opts.questionType}
                onChange={(e) => setOpts({ ...opts, questionType: e.target.value })}
              >
                {TYPES.map((t) => (
                  <option key={t.v} value={t.v}>
                    {t.l}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Difficulty"
                value={opts.difficulty}
                onChange={(e) => setOpts({ ...opts, difficulty: e.target.value as Difficulty })}
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </SelectField>
              <TextField
                label="Questions"
                name="count"
                type="number"
                min={1}
                max={10}
                value={opts.count}
                onChange={(e) => setOpts({ ...opts, count: Number(e.target.value) })}
              />
              <SelectField
                label="Language"
                value={opts.language}
                onChange={(e) => setOpts({ ...opts, language: e.target.value as Lang })}
              >
                {LANGS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="form-actions">
              <Button variant="ai" loading={busy} disabled={!tid} onClick={generate}>
                <Sparkles size={16} /> Generate questions
              </Button>
            </div>
          </Card>
          {set ? <PracticeRunner key={set.id} set={set} onDone={() => history.reload()} /> : null}
          {cid && tid ? <SummaryBox courseId={cid} topicId={tid} defaultLang={opts.language} /> : null}
          <Card title="Your practice history">
            <Loader state={history}>
              {(p) =>
                p.items.length === 0 ? (
                  <p className="muted">No practice sets yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Topic</th>
                          <th>Type</th>
                          <th>Difficulty</th>
                          <th>Score</th>
                          <th>Date</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {p.items.map((s) => (
                          <tr key={s.id}>
                            <td>{s.topicName}</td>
                            <td>{TYPES.find((t) => t.v === s.questionType)?.l}</td>
                            <td>
                              <Badge value={s.difficulty} />
                            </td>
                            <td>{s.checked ? `${s.score} / ${s.total}` : 'Not checked'}</td>
                            <td>{formatDateTime(s.createdAt)}</td>
                            <td>
                              <Button
                                className="btn-sm"
                                variant="secondary"
                                onClick={async () => setSet(await coursesApi.practice(s.id))}
                              >
                                Open
                              </Button>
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
      )}
    </>
  )
}

function PracticeRunner({ set, onDone }: { set: PracticeSet; onDone: () => void }) {
  const [answers, setAnswers] = useState<Record<number, { optionId?: number; text?: string }>>(
    Object.fromEntries(
      set.questions
        .filter((q) => q.studentAnswer)
        .map((q) => [
          q.id,
          q.type === 'MCQ' ? { optionId: Number(q.studentAnswer) } : { text: q.studentAnswer ?? '' },
        ]),
    ),
  )
  const [result, setResult] = useState<PracticeResult | null>(
    set.checked
      ? {
          score: set.score ?? 0,
          total: set.total,
          results: set.questions.map((q) => ({
            questionId: q.id,
            isCorrect: q.isCorrect ?? null,
            correctAnswer: q.correctAnswer ?? '',
            explanation: q.explanation,
          })),
        }
      : null,
  )
  const [busy, setBusy] = useState(false)
  const check = async () => {
    setBusy(true)
    try {
      const r = await coursesApi.checkPractice(
        set.id,
        set.questions.map((q) => ({ questionId: q.id, ...answers[q.id] })),
      )
      setResult(r)
      onDone()
      if (r.score === r.total) celebrate()
      notify.success(`You scored ${r.score} / ${r.total}. +10 XP`)
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const res = (id: number) => result?.results.find((r) => r.questionId === id)
  return (
    <Card
      title={`${set.topicName} · ${set.questions.length} questions`}
      actions={
        result ? (
          <span className="badge badge-green">
            Score {result.score} / {result.total}
          </span>
        ) : null
      }
    >
      <div className="stack">
        {set.questions.map((q, i) => {
          const r = res(q.id)
          const a = answers[q.id] ?? {}
          return (
            <div
              key={q.id}
              className={`question ${r ? (r.isCorrect === true ? 'correct' : r.isCorrect === false ? 'wrong' : '') : ''}`}
            >
              <div className="row">
                <span className="q-num">Q{i + 1}</span>
                <strong>{q.text}</strong>
              </div>
              {q.type === 'MCQ'
                ? (q.options ?? []).map((o) => (
                    <label key={o.id} className={`option ${a.optionId === o.id ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name={`q${q.id}`}
                        disabled={!!result}
                        checked={a.optionId === o.id}
                        onChange={() => setAnswers({ ...answers, [q.id]: { optionId: o.id } })}
                      />
                      {o.text}
                    </label>
                  ))
                : null}
              {q.type === 'TRUE_FALSE'
                ? ['TRUE', 'FALSE'].map((v) => (
                    <label key={v} className={`option ${a.text === v ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name={`q${q.id}`}
                        disabled={!!result}
                        checked={a.text === v}
                        onChange={() => setAnswers({ ...answers, [q.id]: { text: v } })}
                      />
                      {v === 'TRUE' ? 'True' : 'False'}
                    </label>
                  ))
                : null}
              {q.type === 'FILL_BLANK' || q.type === 'SHORT_ANSWER' ? (
                <TextField
                  label="Your answer"
                  name={`a${q.id}`}
                  disabled={!!result}
                  value={a.text ?? ''}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: { text: e.target.value } })}
                />
              ) : null}
              {r ? (
                <div className="small">
                  <span className="row">
                    {r.isCorrect === true ? (
                      <>
                        <CheckCircle2 size={16} color="var(--green)" /> Correct
                      </>
                    ) : r.isCorrect === false ? (
                      <>
                        <XCircle size={16} color="var(--red)" /> Not quite
                      </>
                    ) : (
                      'Compare with the model answer:'
                    )}
                  </span>
                  {r.isCorrect !== true ? (
                    <p style={{ margin: '0.3rem 0' }}>
                      <strong>Answer:</strong>{' '}
                      {q.type === 'MCQ'
                        ? q.options?.find((o) => String(o.id) === r.correctAnswer)?.text
                        : r.correctAnswer}
                    </p>
                  ) : null}
                  {r.explanation ? (
                    <p className="muted" style={{ margin: 0 }}>
                      {r.explanation}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        })}
        {!result ? (
          <div className="form-actions">
            <Button loading={busy} onClick={check}>
              Check my answers
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  )
}
