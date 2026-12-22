import { CheckCircle2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Badge, Button, SelectField, TextArea, TextField } from '../../components/ui'
import { notify } from '../../lib/notify'
import { errorMessage, useApi } from '../../lib/useApi'
import { coursesApi, LANGS, type Difficulty, type Lang } from '../courses/api'
import {
  examsApi,
  QUESTION_TYPES,
  typeLabel,
  type Question,
  type QuestionInput,
  type QuestionType,
} from './api'

/** Course drop-down for lecturer pages. Picks the first course by default. */
export function useCoursePick(initial = 0) {
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(initial)
  const cid = courseId || courses.data?.[0]?.id || 0
  const picker = (
    <SelectField label="Course" value={cid} onChange={(e) => setCourseId(Number(e.target.value))}>
      {(courses.data ?? []).map((c) => (
        <option key={c.id} value={c.id}>
          {c.title}
        </option>
      ))}
    </SelectField>
  )
  return { courses, cid, picker }
}

const emptyInput = (topicId: number): QuestionInput => ({
  topicId,
  type: 'MCQ',
  difficulty: 'EASY',
  marks: 1,
  language: 'EN',
  text: '',
  options: [
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
  correctAnswer: 'TRUE',
  acceptedAnswers: [''],
  modelAnswer: '',
  explanation: '',
})

/** Create or edit one question. The form changes with the question type. */
export function QuestionForm({
  courseId,
  question,
  onSaved,
}: {
  courseId: number
  question?: Question
  onSaved: (q: Question) => void
}) {
  const topics = useApi(() => coursesApi.topics(courseId), [courseId])
  const [v, setV] = useState<QuestionInput>(() =>
    question
      ? {
          ...question,
          explanation: question.explanation ?? '',
          modelAnswer: question.modelAnswer ?? '',
          options:
            question.options?.map((o) => ({ text: o.text, isCorrect: o.isCorrect })) ?? emptyInput(0).options,
          acceptedAnswers: question.acceptedAnswers?.length ? question.acceptedAnswers : [''],
          correctAnswer: question.correctAnswer ?? 'TRUE',
        }
      : emptyInput(0),
  )
  const [busy, setBusy] = useState(false)
  const topicId = v.topicId || topics.data?.[0]?.id || 0
  const set = (patch: Partial<QuestionInput>) => setV({ ...v, ...patch })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const body: QuestionInput = {
      ...v,
      topicId,
      options: v.type === 'MCQ' ? v.options : undefined,
      correctAnswer: v.type === 'TRUE_FALSE' ? v.correctAnswer : undefined,
      acceptedAnswers: v.type === 'FILL_BLANK' ? v.acceptedAnswers?.filter((a) => a.trim()) : undefined,
    }
    try {
      const saved = question
        ? await examsApi.updateQuestion(question.id, body)
        : await examsApi.createQuestion(courseId, body)
      notify.success(question ? 'Question updated (back to draft for review)' : 'Question saved as a draft')
      onSaved(saved)
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={save}>
      <div className="form-row">
        <SelectField label="Topic" value={topicId} onChange={(e) => set({ topicId: Number(e.target.value) })}>
          {(topics.data ?? []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Type"
          value={v.type}
          onChange={(e) => set({ type: e.target.value as QuestionType })}
        >
          {QUESTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Difficulty"
          value={v.difficulty}
          onChange={(e) => set({ difficulty: e.target.value as Difficulty })}
        >
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </SelectField>
        <TextField
          label="Marks"
          type="number"
          min={0.5}
          max={100}
          step={0.5}
          value={v.marks}
          onChange={(e) => set({ marks: Number(e.target.value) })}
        />
        <SelectField
          label="Language"
          value={v.language}
          onChange={(e) => set({ language: e.target.value as Lang })}
        >
          {LANGS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </SelectField>
      </div>
      <TextArea
        label="Question"
        required
        minLength={3}
        maxLength={4000}
        rows={3}
        value={v.text}
        onChange={(e) => set({ text: e.target.value })}
      />

      {v.type === 'MCQ' ? (
        <div className="stack-sm">
          <strong className="small">Options (tick the correct one)</strong>
          {v.options!.map((o, i) => (
            <div key={i} className="row">
              <input
                type="radio"
                name="correct"
                aria-label={`Option ${i + 1} is correct`}
                checked={o.isCorrect}
                onChange={() => set({ options: v.options!.map((x, j) => ({ ...x, isCorrect: j === i })) })}
              />
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder={`Option ${i + 1}`}
                value={o.text}
                maxLength={500}
                onChange={(e) =>
                  set({ options: v.options!.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })
                }
              />
              {v.options!.length > 2 ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="btn-sm"
                  aria-label="Remove option"
                  onClick={() => set({ options: v.options!.filter((_, j) => j !== i) })}
                >
                  <Trash2 size={14} />
                </Button>
              ) : null}
            </div>
          ))}
          {v.options!.length < 6 ? (
            <div>
              <Button
                type="button"
                variant="secondary"
                className="btn-sm"
                onClick={() => set({ options: [...v.options!, { text: '', isCorrect: false }] })}
              >
                <Plus size={14} /> Add option
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      {v.type === 'TRUE_FALSE' ? (
        <SelectField
          label="Correct answer"
          value={v.correctAnswer}
          onChange={(e) => set({ correctAnswer: e.target.value as 'TRUE' | 'FALSE' })}
        >
          <option value="TRUE">True</option>
          <option value="FALSE">False</option>
        </SelectField>
      ) : null}
      {v.type === 'FILL_BLANK' ? (
        <TextField
          label="Accepted answers"
          hint="Separate with commas, e.g. newton, N (capital letters and extra spaces are ignored)"
          value={v.acceptedAnswers?.join(', ')}
          onChange={(e) => set({ acceptedAnswers: e.target.value.split(',').map((a) => a.trimStart()) })}
        />
      ) : null}
      {v.type === 'SHORT_ANSWER' || v.type === 'STRUCTURED' || v.type === 'ESSAY' ? (
        <TextArea
          label="Model answer / marking guide"
          hint="Only you see this when marking."
          rows={3}
          value={v.modelAnswer}
          onChange={(e) => set({ modelAnswer: e.target.value })}
        />
      ) : null}
      <TextArea
        label="Explanation (shown to students after results are released)"
        rows={2}
        value={v.explanation}
        onChange={(e) => set({ explanation: e.target.value })}
      />
      <div className="form-actions">
        <Button loading={busy} disabled={!topicId}>
          {question ? 'Save changes' : 'Save question'}
        </Button>
      </div>
    </form>
  )
}

/** One question as the lecturer sees it (with the answer). */
export function QuestionView({ q, actions }: { q: Question; actions?: React.ReactNode }) {
  return (
    <div className="question">
      <div className="row-between">
        <div className="row small">
          <Badge value={q.status} />
          <Badge value={q.difficulty} />
          <span className="muted">
            {typeLabel(q.type)} · {q.marks} marks · {q.topicName}
          </span>
          {q.source === 'AI' ? <Badge value="AI" label="AI draft" /> : null}
        </div>
        <div className="row">{actions}</div>
      </div>
      <div className="pre-wrap">{q.text}</div>
      {q.options?.map((o) => (
        <div key={o.id} className={`option${o.isCorrect ? ' selected' : ''}`}>
          {o.isCorrect ? <CheckCircle2 size={16} /> : <span style={{ width: 16 }} />}
          {o.text}
        </div>
      ))}
      {q.type === 'TRUE_FALSE' ? (
        <div className="small">
          Answer: <strong>{q.correctAnswer === 'TRUE' ? 'True' : 'False'}</strong>
        </div>
      ) : null}
      {q.type === 'FILL_BLANK' ? (
        <div className="small">
          Accepted: <strong>{q.acceptedAnswers?.join(' / ')}</strong>
        </div>
      ) : null}
      {q.modelAnswer ? <div className="small muted">Marking guide: {q.modelAnswer}</div> : null}
      {q.rejectReason && q.status === 'REJECTED' ? (
        <div className="small" style={{ color: 'var(--red)' }}>
          Rejected: {q.rejectReason}
        </div>
      ) : null}
    </div>
  )
}
