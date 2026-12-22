import { Archive, Check, FileQuestionMark, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Modal } from '../../../components/Modal'
import {
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  Pagination,
  SelectField,
  TextField,
} from '../../../components/ui'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, LANGS, type Difficulty, type Lang } from '../../courses/api'
import { examsApi, QUESTION_TYPES, type Question } from '../api'
import { QuestionForm, QuestionView, useCoursePick } from '../components'

/** Lecturer: all official questions of a course. New and edited questions are DRAFT until approved. */
export function QuestionBankPage() {
  const { courses, cid, picker } = useCoursePick()
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [f, setF] = useState({ topicId: 0, type: '', difficulty: '', status: '', search: '', page: 1 })
  const list = useApi(
    () => (cid ? examsApi.questions(cid, { ...f, topicId: f.topicId || undefined }) : Promise.resolve(null)),
    [cid, f],
  )
  const [editing, setEditing] = useState<Question | 'new' | null>(null)
  const filter = (patch: Partial<typeof f>) => setF({ ...f, ...patch, page: 1 })

  const act = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn()
      notify.success(done)
      list.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const reject = (q: Question) => {
    const reason = window.prompt('Why is this question rejected?')
    if (reason) void act(() => examsApi.setQuestionStatus(q.id, 'REJECTED', reason), 'Question rejected')
  }

  return (
    <>
      <PageHeader
        title="Question bank"
        subtitle="Official exam questions for each course. Only approved questions can go into an exam."
        actions={
          <>
            <Link to="/lecturer/questions/ai" className="btn btn-ai">
              <Sparkles size={16} /> AI questions
            </Link>
            <Button disabled={!cid} onClick={() => setEditing('new')}>
              <Plus size={16} /> New question
            </Button>
          </>
        }
      />
      {courses.data?.length === 0 ? (
        <Card>
          <EmptyState title="No courses yet" icon={FileQuestionMark}>
            Create a course first.
          </EmptyState>
        </Card>
      ) : (
        <div className="stack">
          <Card>
            <div className="form-row">
              {picker}
              <SelectField
                label="Topic"
                value={f.topicId}
                onChange={(e) => filter({ topicId: Number(e.target.value) })}
              >
                <option value={0}>All topics</option>
                {(topics.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Type" value={f.type} onChange={(e) => filter({ type: e.target.value })}>
                <option value="">All types</option>
                {QUESTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Status"
                value={f.status}
                onChange={(e) => filter({ status: e.target.value })}
              >
                <option value="">Not archived</option>
                <option value="DRAFT">Draft (to review)</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="ARCHIVED">Archived</option>
              </SelectField>
              <TextField
                label="Search"
                placeholder="Words in the question"
                value={f.search}
                onChange={(e) => filter({ search: e.target.value })}
              />
            </div>
          </Card>
          <Loader state={list}>
            {(p) =>
              !p || p.items.length === 0 ? (
                <Card>
                  <EmptyState title="No questions here yet" icon={FileQuestionMark}>
                    Add one, or let AI draft some for you to review.
                  </EmptyState>
                </Card>
              ) : (
                <>
                  <div className="stack-sm">
                    {p.items.map((q) => (
                      <QuestionView
                        key={q.id}
                        q={q}
                        actions={
                          <>
                            {q.status !== 'APPROVED' && q.status !== 'ARCHIVED' ? (
                              <Button
                                className="btn-sm"
                                variant="secondary"
                                onClick={() =>
                                  act(() => examsApi.setQuestionStatus(q.id, 'APPROVED'), 'Approved')
                                }
                              >
                                <Check size={14} /> Approve
                              </Button>
                            ) : null}
                            {q.status === 'DRAFT' ? (
                              <Button className="btn-sm" variant="ghost" onClick={() => reject(q)}>
                                <X size={14} /> Reject
                              </Button>
                            ) : null}
                            <Button
                              className="btn-sm"
                              variant="ghost"
                              aria-label="Edit"
                              onClick={() => setEditing(q)}
                            >
                              <Pencil size={14} />
                            </Button>
                            {q.status !== 'ARCHIVED' ? (
                              <Button
                                className="btn-sm"
                                variant="ghost"
                                aria-label="Archive"
                                onClick={() =>
                                  act(() => examsApi.setQuestionStatus(q.id, 'ARCHIVED'), 'Archived')
                                }
                              >
                                <Archive size={14} />
                              </Button>
                            ) : null}
                            {(q.status === 'DRAFT' || q.status === 'REJECTED') && q.usedInExams === 0 ? (
                              <Button
                                className="btn-sm"
                                variant="ghost"
                                aria-label="Delete"
                                onClick={() => act(() => examsApi.deleteQuestion(q.id), 'Deleted')}
                              >
                                <Trash2 size={14} />
                              </Button>
                            ) : null}
                          </>
                        }
                      />
                    ))}
                  </div>
                  <Pagination
                    page={p.page}
                    pageSize={p.pageSize}
                    total={p.total}
                    onPage={(page) => setF({ ...f, page })}
                  />
                </>
              )
            }
          </Loader>
        </div>
      )}
      <Modal
        open={editing !== null}
        wide
        title={editing === 'new' ? 'New question' : 'Edit question'}
        onClose={() => setEditing(null)}
      >
        {editing ? (
          <QuestionForm
            courseId={cid}
            question={editing === 'new' ? undefined : editing}
            onSaved={() => {
              setEditing(null)
              list.reload()
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}

/** Lecturer: AI drafts questions from a topic's materials. Every draft must be approved before it can be used. */
export function AiQuestionsPage() {
  const { cid, picker } = useCoursePick()
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [o, setO] = useState({
    topicId: 0,
    type: '',
    difficulty: 'MEDIUM' as Difficulty,
    count: 5,
    language: 'EN' as Lang,
    focus: '',
  })
  const tid = o.topicId || topics.data?.[0]?.id || 0
  const [drafts, setDrafts] = useState<Question[]>([])
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<Question | null>(null)

  const generate = async () => {
    setBusy(true)
    try {
      const r = await examsApi.aiGenerate(cid, {
        ...o,
        topicId: tid,
        type: o.type || undefined,
        focus: o.focus || undefined,
      })
      setDrafts(r.questions)
      notify.success(
        `${r.questions.length} draft questions ready for review${r.rejected ? ` (${r.rejected} unusable AI items were dropped)` : ''}`,
      )
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const setStatus = async (q: Question, status: string) => {
    const reason = status === 'REJECTED' ? (window.prompt('Why is this question rejected?') ?? '') : undefined
    if (status === 'REJECTED' && !reason) return
    try {
      const u = await examsApi.setQuestionStatus(q.id, status, reason)
      setDrafts(drafts.map((d) => (d.id === u.id ? u : d)))
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const approveAll = async () => {
    const ids = drafts.filter((d) => d.status === 'DRAFT').map((d) => d.id)
    if (!ids.length) return
    await examsApi.bulkStatus(cid, ids, 'APPROVED')
    setDrafts(drafts.map((d) => (ids.includes(d.id) ? { ...d, status: 'APPROVED' } : d)))
    notify.success(`${ids.length} questions approved`)
  }

  return (
    <>
      <PageHeader
        title="AI question generator"
        subtitle="AI writes draft questions from your topic materials. You review each one: nothing reaches students until you approve it."
      />
      <div className="stack">
        <Card ai title="Generate drafts" icon={Sparkles}>
          <div className="form-row">
            {picker}
            <SelectField
              label="Topic"
              value={tid}
              onChange={(e) => setO({ ...o, topicId: Number(e.target.value) })}
            >
              {(topics.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Type" value={o.type} onChange={(e) => setO({ ...o, type: e.target.value })}>
              <option value="">Mixed</option>
              {QUESTION_TYPES.slice(0, 4).map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Difficulty"
              value={o.difficulty}
              onChange={(e) => setO({ ...o, difficulty: e.target.value as Difficulty })}
            >
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </SelectField>
            <TextField
              label="How many"
              type="number"
              min={1}
              max={10}
              value={o.count}
              onChange={(e) => setO({ ...o, count: Number(e.target.value) })}
            />
            <SelectField
              label="Language"
              value={o.language}
              onChange={(e) => setO({ ...o, language: e.target.value as Lang })}
            >
              {LANGS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField
            label="Focus (optional)"
            placeholder="e.g. units and formulas"
            maxLength={300}
            value={o.focus}
            onChange={(e) => setO({ ...o, focus: e.target.value })}
          />
          <div className="form-actions">
            <Button variant="ai" loading={busy} disabled={!tid} onClick={generate}>
              <Sparkles size={16} /> Generate drafts
            </Button>
          </div>
        </Card>
        {drafts.length > 0 ? (
          <Card
            title="Review the drafts"
            actions={
              <Button className="btn-sm" variant="secondary" onClick={approveAll}>
                <Check size={14} /> Approve all drafts
              </Button>
            }
          >
            <div className="stack-sm">
              {drafts.map((q) => (
                <QuestionView
                  key={q.id}
                  q={q}
                  actions={
                    q.status === 'DRAFT' ? (
                      <>
                        <Button
                          className="btn-sm"
                          variant="secondary"
                          onClick={() => setStatus(q, 'APPROVED')}
                        >
                          <Check size={14} /> Approve
                        </Button>
                        <Button className="btn-sm" variant="ghost" onClick={() => setEditing(q)}>
                          <Pencil size={14} /> Edit
                        </Button>
                        <Button className="btn-sm" variant="ghost" onClick={() => setStatus(q, 'REJECTED')}>
                          <X size={14} /> Reject
                        </Button>
                      </>
                    ) : null
                  }
                />
              ))}
            </div>
          </Card>
        ) : null}
      </div>
      <Modal open={!!editing} wide title="Edit AI draft" onClose={() => setEditing(null)}>
        {editing ? (
          <QuestionForm
            courseId={cid}
            question={editing}
            onSaved={(u) => {
              setDrafts(drafts.map((d) => (d.id === u.id ? u : d)))
              setEditing(null)
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}
