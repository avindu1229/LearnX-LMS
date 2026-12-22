import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Modal, Tabs } from '../../../components/Modal'
import { PricingPanel } from '../../engagement/RegistrationPages'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  Pagination,
  SelectField,
  TextArea,
  TextField,
} from '../../../components/ui'
import { formatDate, formatLkr } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, LANGS, type CourseDetail, type Lang, type Material, type Topic } from '../api'
import { CourseForm } from '../components/CourseForm'
import { kindIcon, langLabel, MaterialViewer } from '../components/MaterialViewer'

/** Module 2: one course. Students study it; the owner lecturer (or an admin) manages topics, materials and students. */
export function CourseDetailPage() {
  const { courseId } = useParams()
  const id = Number(courseId)
  const course = useApi(() => coursesApi.course(id), [id])
  return <Loader state={course}>{(c) => <CourseView course={c} onChange={course.reload} />}</Loader>
}

type Tab = 'content' | 'students' | 'pricing'

function CourseView({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const user = useCurrentUser()
  const manage = course.isOwner || user.role === 'admin'
  const [tab, setTab] = useState<Tab>('content')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const setStatus = async (status: string) => {
    setBusy(true)
    try {
      await coursesApi.setStatus(course.id, status)
      notify.success(`Course ${status.toLowerCase()}.`)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <PageHeader
        title={course.title}
        subtitle={
          <span className="row">
            <span className="badge badge-blue">{course.courseCode}</span>
            <Badge value={course.status} />
            <span>
              {course.subject.name} · {course.lecturer.fullName}
              {course.semester ? ` · ${course.semester}` : ''}
              {course.academicYear ? ` ${course.academicYear}` : ''}
            </span>
          </span>
        }
        actions={
          manage ? (
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                <Pencil size={15} /> Edit
              </Button>
              {course.status !== 'PUBLISHED' ? (
                <Button loading={busy} onClick={() => setStatus('PUBLISHED')}>
                  Publish
                </Button>
              ) : (
                <Button variant="secondary" loading={busy} onClick={() => setStatus('ARCHIVED')}>
                  Archive
                </Button>
              )}
            </>
          ) : (
            <>
              <Link className="btn btn-ai" to={`/ask-my-course?course=${course.id}`}>
                <Sparkles size={15} /> Ask this course
              </Link>
              <Link className="btn btn-secondary" to={`/practice?course=${course.id}`}>
                Practice
              </Link>
            </>
          )
        }
      />
      <div className="stats" style={{ marginBottom: '1rem' }}>
        <div className="stat stat-blue">
          <span className="stat-label">Topics</span>
          <strong className="stat-value">{course.topicCount}</strong>
        </div>
        <div className="stat stat-green">
          <span className="stat-label">Students</span>
          <strong className="stat-value">{course.studentCount}</strong>
        </div>
        <div className="stat stat-amber">
          <span className="stat-label">Monthly fee</span>
          <strong className="stat-value" style={{ fontSize: '1.2rem' }}>
            {course.priceLkr > 0 ? formatLkr(course.priceLkr) : 'Free'}
          </strong>
        </div>
      </div>
      {course.description ? (
        <Card>
          <p style={{ margin: 0 }}>{course.description}</p>
        </Card>
      ) : null}
      <div className="mt" />
      {manage ? (
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'content', label: 'Topics & materials' },
            { value: 'students', label: `Students (${course.studentCount})` },
            { value: 'pricing', label: 'Monthly prices' },
          ]}
        />
      ) : null}
      {tab === 'content' ? (
        <ContentTab course={course} manage={manage} onChange={onChange} />
      ) : tab === 'students' ? (
        <StudentsTab courseId={course.id} />
      ) : (
        <PricingPanel courseId={course.id} />
      )}
      <Modal open={editing} title="Edit course" onClose={() => setEditing(false)} wide>
        <CourseForm
          course={course}
          admin={user.role === 'admin'}
          onSaved={() => {
            setEditing(false)
            notify.success('Course saved.')
            onChange()
          }}
        />
      </Modal>
    </>
  )
}

function ContentTab({
  course,
  manage,
  onChange,
}: {
  course: CourseDetail
  manage: boolean
  onChange: () => void
}) {
  const user = useCurrentUser()
  const student = user.role === 'student'
  const [params, setParams] = useSearchParams()
  const materials = useApi(() => coursesApi.materials(course.id), [course.id])
  const [adding, setAdding] = useState<Topic | null>(null)
  const [topicForm, setTopicForm] = useState<{ topic?: Topic; open: boolean }>({ open: false })
  const [editMaterial, setEditMaterial] = useState<Material | null>(null)
  const viewing = params.get('material') ? Number(params.get('material')) : null
  const byTopic = (t: number) => (materials.data ?? []).filter((m) => m.topicId === t)
  const done = (materials.data ?? []).filter((m) => m.isCompleted).length
  const total = (materials.data ?? []).length

  const move = async (index: number, dir: -1 | 1) => {
    const ids = course.topics.map((t) => t.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    try {
      await coursesApi.reorderTopics(course.id, ids)
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const removeTopic = async (t: Topic) => {
    if (!window.confirm(`Delete topic "${t.name}"?`)) return
    try {
      await coursesApi.deleteTopic(t.id)
      notify.success('Topic deleted.')
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const setMaterialStatus = async (m: Material, status: string) => {
    try {
      await coursesApi.updateMaterial(m.id, {
        title: m.title,
        description: m.description,
        topicId: m.topicId,
        language: m.language,
        status,
      })
      notify.success(status === 'PUBLISHED' ? 'Published. Students were notified.' : 'Saved.')
      materials.reload()
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const archive = async (m: Material) => {
    if (!window.confirm(`Remove "${m.title}" for students? It is kept in the history.`)) return
    try {
      await coursesApi.archiveMaterial(m.id)
      materials.reload()
      onChange()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <>
      {student && total > 0 ? (
        <Card className="mt">
          <div className="row-between">
            <strong>Your progress</strong>
            <span className="muted">
              {done} of {total} materials done
            </span>
          </div>
          <div className="progress progress-lg mt">
            <span style={{ width: `${Math.round((100 * done) / total)}%` }} />
          </div>
        </Card>
      ) : null}
      {manage ? (
        <div className="row" style={{ margin: '0.75rem 0' }}>
          <Button onClick={() => setTopicForm({ open: true })}>
            <Plus size={16} /> Add topic
          </Button>
        </div>
      ) : (
        <div className="mt" />
      )}
      {course.topics.length === 0 ? (
        <Card>
          <EmptyState title="No topics yet" icon={Layers}>
            {manage
              ? 'Add the first topic, then upload materials to it.'
              : 'Your lecturer has not added topics yet.'}
          </EmptyState>
        </Card>
      ) : null}
      {course.topics.map((t, i) => (
        <details key={t.id} className="topic" open={i === 0}>
          <summary>
            <span className="row">
              <span className="q-num">{i + 1}</span>
              {t.name}
              <span className="muted small">{byTopic(t.id).length} materials</span>
            </span>
            {manage ? (
              <span className="row" onClick={(e) => e.preventDefault()}>
                <button className="icon-btn" aria-label="Move up" onClick={() => move(i, -1)}>
                  <ArrowUp size={15} />
                </button>
                <button className="icon-btn" aria-label="Move down" onClick={() => move(i, 1)}>
                  <ArrowDown size={15} />
                </button>
                <button
                  className="icon-btn"
                  aria-label="Rename topic"
                  onClick={() => setTopicForm({ open: true, topic: t })}
                >
                  <Pencil size={15} />
                </button>
                <button className="icon-btn" aria-label="Delete topic" onClick={() => removeTopic(t)}>
                  <Trash2 size={15} />
                </button>
                <Button className="btn-sm" onClick={() => setAdding(t)}>
                  <Upload size={14} /> Add material
                </Button>
              </span>
            ) : null}
          </summary>
          <div className="topic-body">
            {t.description ? (
              <p className="muted" style={{ margin: 0 }}>
                {t.description}
              </p>
            ) : null}
            {byTopic(t.id).length === 0 ? (
              <span className="muted small">No materials in this topic yet.</span>
            ) : null}
            {byTopic(t.id).map((m) => {
              const Icon = kindIcon[m.kind]
              return (
                <div key={m.id} className={`material ${m.isCompleted ? 'done' : ''}`}>
                  <span className="row" style={{ minWidth: 0, flex: 1 }}>
                    <span className="material-icon">
                      {m.isCompleted ? <CheckCircle2 size={17} color="var(--green)" /> : <Icon size={17} />}
                    </span>
                    <span style={{ display: 'grid', minWidth: 0 }}>
                      <button className="link-btn" onClick={() => setParams({ material: String(m.id) })}>
                        <strong>{m.title}</strong>
                      </button>
                      <span className="muted small">
                        {m.kind === 'FILE' ? m.fileName : m.kind === 'LINK' ? 'Web link' : 'Note'} ·{' '}
                        {langLabel(m.language)} · {formatDate(m.uploadedAt)}
                      </span>
                    </span>
                  </span>
                  <span className="row">
                    {manage ? (
                      <>
                        <Badge value={m.status} />
                        {m.kind !== 'LINK' ? (
                          <Badge
                            value={
                              m.textStatus === 'INDEXED'
                                ? 'ACTIVE'
                                : m.textStatus === 'FAILED'
                                  ? 'REJECTED'
                                  : 'DRAFT'
                            }
                            label={
                              m.textStatus === 'INDEXED'
                                ? 'AI ready'
                                : m.textStatus === 'NO_TEXT'
                                  ? 'No text'
                                  : humanText(m.textStatus)
                            }
                          />
                        ) : null}
                        {m.status === 'DRAFT' ? (
                          <Button className="btn-sm" onClick={() => setMaterialStatus(m, 'PUBLISHED')}>
                            Publish
                          </Button>
                        ) : (
                          <Button
                            className="btn-sm"
                            variant="secondary"
                            onClick={() => setMaterialStatus(m, 'DRAFT')}
                          >
                            Unpublish
                          </Button>
                        )}
                        <button
                          className="icon-btn"
                          aria-label="Edit material"
                          onClick={() => setEditMaterial(m)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button className="icon-btn" aria-label="Remove material" onClick={() => archive(m)}>
                          <Trash2 size={15} />
                        </button>
                      </>
                    ) : (
                      <Button
                        className="btn-sm"
                        variant="secondary"
                        onClick={() => setParams({ material: String(m.id) })}
                      >
                        Open
                      </Button>
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        </details>
      ))}
      <MaterialViewer
        id={viewing}
        student={student}
        onClose={() => setParams({})}
        onCompleted={materials.reload}
      />
      <Modal
        open={adding !== null}
        title={`Add material${adding ? ` to ${adding.name}` : ''}`}
        onClose={() => setAdding(null)}
        wide
      >
        {adding ? (
          <AddMaterialForm
            courseId={course.id}
            topic={adding}
            onSaved={() => {
              setAdding(null)
              materials.reload()
              onChange()
            }}
          />
        ) : null}
      </Modal>
      <Modal
        open={topicForm.open}
        title={topicForm.topic ? 'Rename topic' : 'Add topic'}
        onClose={() => setTopicForm({ open: false })}
      >
        {topicForm.open ? (
          <TopicForm
            courseId={course.id}
            topic={topicForm.topic}
            onSaved={() => {
              setTopicForm({ open: false })
              onChange()
            }}
          />
        ) : null}
      </Modal>
      <Modal open={editMaterial !== null} title="Edit material" onClose={() => setEditMaterial(null)}>
        {editMaterial ? (
          <EditMaterialForm
            m={editMaterial}
            topics={course.topics}
            onSaved={() => {
              setEditMaterial(null)
              materials.reload()
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}

const humanText = (s: string) => (s === 'PENDING' ? 'Reading text…' : s === 'FAILED' ? 'Text failed' : s)

function TopicForm({ courseId, topic, onSaved }: { courseId: number; topic?: Topic; onSaved: () => void }) {
  const [name, setName] = useState(topic?.name ?? '')
  const [description, setDescription] = useState(topic?.description ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (topic) await coursesApi.updateTopic(topic.id, { name, description })
      else await coursesApi.createTopic(courseId, { name, description })
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Topic name"
        name="name"
        required
        minLength={2}
        maxLength={150}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextArea
        label="Description"
        name="description"
        maxLength={500}
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          Save topic
        </Button>
      </div>
    </form>
  )
}

function AddMaterialForm({
  courseId,
  topic,
  onSaved,
}: {
  courseId: number
  topic: Topic
  onSaved: () => void
}) {
  const [kind, setKind] = useState<'FILE' | 'NOTE' | 'LINK'>('FILE')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState<Lang>('EN')
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [publish, setPublish] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const form = new FormData()
    form.set('topicId', String(topic.id))
    form.set('title', title)
    form.set('description', description)
    form.set('language', language)
    form.set('publish', String(publish))
    if (kind === 'FILE' && file) form.set('file', file)
    if (kind === 'NOTE') form.set('text', text)
    if (kind === 'LINK') form.set('url', url)
    try {
      const m = await coursesApi.createMaterial(courseId, form)
      notify.success(m.textStatus === 'INDEXED' ? 'Uploaded. The AI can now use this material.' : 'Uploaded.')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <Tabs
        value={kind}
        onChange={setKind}
        tabs={[
          { value: 'FILE', label: 'Upload a file' },
          { value: 'NOTE', label: 'Write a note' },
          { value: 'LINK', label: 'Add a link' },
        ]}
      />
      <TextField
        label="Title"
        name="title"
        required
        minLength={2}
        maxLength={150}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      {kind === 'FILE' ? (
        <TextField
          label="File"
          name="file"
          type="file"
          required
          accept=".pdf,.docx,.pptx,.txt,.md,.jpg,.jpeg,.png"
          hint="PDF, Word, PowerPoint, text or image. Text is read so the AI can answer questions from it."
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      ) : null}
      {kind === 'NOTE' ? (
        <TextArea
          label="Note"
          name="text"
          required
          rows={8}
          maxLength={50000}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      ) : null}
      {kind === 'LINK' ? (
        <TextField
          label="Link"
          name="url"
          type="url"
          required
          placeholder="https://"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      ) : null}
      <TextArea
        label="Description"
        name="description"
        rows={2}
        maxLength={1000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="form-row">
        <SelectField label="Language" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>
          {LANGS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </SelectField>
        <label className="row" style={{ alignSelf: 'end', paddingBottom: '0.6rem' }}>
          <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> Publish
          now and notify students
        </label>
      </div>
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          <Upload size={15} /> Add material
        </Button>
      </div>
    </form>
  )
}

function EditMaterialForm({ m, topics, onSaved }: { m: Material; topics: Topic[]; onSaved: () => void }) {
  const [form, setForm] = useState({
    title: m.title,
    description: m.description ?? '',
    topicId: m.topicId,
    language: m.language,
    status: m.status,
  })
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await coursesApi.updateMaterial(m.id, form)
      notify.success('Material saved.')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Title"
        name="title"
        required
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />
      <TextArea
        label="Description"
        name="description"
        rows={2}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />
      <div className="form-row">
        <SelectField
          label="Topic"
          value={form.topicId}
          onChange={(e) => setForm({ ...form, topicId: Number(e.target.value) })}
        >
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Language"
          value={form.language}
          onChange={(e) => setForm({ ...form, language: e.target.value as Lang })}
        >
          {LANGS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Status"
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value as Material['status'] })}
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </SelectField>
      </div>
      <div className="form-actions">
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}

function StudentsTab({ courseId }: { courseId: number }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const state = useApi(() => coursesApi.students(courseId, { search, page }), [courseId, search, page])
  return (
    <Card title="Students in this course" icon={Users}>
      <div className="toolbar">
        <TextField
          label="Search"
          name="search"
          placeholder="Name or student number"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>
      <Loader state={state}>
        {(p) =>
          p.items.length === 0 ? (
            <EmptyState title="No students yet" icon={BookOpen}>
              Students appear here when their payment is approved.
            </EmptyState>
          ) : (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Number</th>
                      <th>Status</th>
                      <th>Joined by</th>
                      <th>Since</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {p.items.map((s) => (
                      <tr key={s.studentId}>
                        <td>
                          <strong>{s.fullName}</strong>
                        </td>
                        <td className="mono">{s.studentNumber}</td>
                        <td>
                          <Badge value={s.status} />
                        </td>
                        <td>
                          {s.source === 'PAYMENT' ? 'Payment' : s.source === 'ADMIN' ? 'Admin' : 'Demo data'}
                        </td>
                        <td>{formatDate(s.enrolledAt)}</td>
                        <td>
                          <Link to={`/lecturer/student-insights?course=${courseId}&student=${s.studentId}`}>
                            Insight
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={p.page} pageSize={p.pageSize} total={p.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </Card>
  )
}
