import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader, SelectField, TextArea, TextField } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { coursesApi, type CourseDetail, type QuizDetail } from './api'

type DraftQuestion = {
  questionText: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctOption: 'A' | 'B' | 'C' | 'D'
}

type ModalMode = null | 'MATERIAL' | 'LIVE_CLASS' | 'RECORDING' | 'QUIZ' | 'TOPIC'

const PLATFORM_LABELS: Record<string, string> = {
  ZOOM: 'Zoom',
  GOOGLE_MEET: 'Google Meet',
  TEAMS: 'Microsoft Teams',
  YOUTUBE_LIVE: 'YouTube Live',
  YOUTUBE: 'YouTube',
  GOOGLE_DRIVE: 'Google Drive',
  OTHER: 'Other',
}

const emptyQuestion = (): DraftQuestion => ({
  questionText: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOption: 'A',
})

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <Button type="button" variant="ghost" onClick={onClose} aria-label="Close">✕</Button>
        </div>
        {children}
      </div>
    </div>
  )
}

function QuizRunner({
  courseId,
  quizId,
  onClose,
  onCompleted,
}: {
  courseId: number
  quizId: number
  onClose: () => void
  onCompleted: () => void
}) {
  const user = useCurrentUser()
  const isStudent = user.role === 'student'
  const state = useApi(() => coursesApi.getQuiz(courseId, quizId), [courseId, quizId])
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ score: number; totalQuestions: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent, quiz: QuizDetail) => {
    e.preventDefault()
    if (Object.keys(answers).length < quiz.questions.length) {
      setError('Please answer all questions before submitting.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await coursesApi.submitQuizAttempt(courseId, quizId, answers)
      setResult({ score: res.score, totalQuestions: res.totalQuestions })
      state.reload()
      onCompleted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quiz.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card title="Quiz" actions={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {error ? <Alert kind="error">{error}</Alert> : null}
      {result ? (
        <Alert kind="success">
          Quiz submitted! You scored <strong>{result.score} / {result.totalQuestions}</strong> (+25 XP on your first attempt).
        </Alert>
      ) : null}
      <Loader state={state}>
        {(quiz) => (
          <div className="stack">
            <div>
              <h3>{quiz.title}</h3>
              {quiz.description ? <p className="muted">{quiz.description}</p> : null}
              <small className="muted">Time limit: {quiz.timeLimitMinutes} minutes · {quiz.questions.length} question(s)</small>
            </div>

            {isStudent && quiz.attempts.length > 0 ? (
              <div className="muted" style={{ fontSize: '0.9rem' }}>
                Previous attempts:{' '}
                {quiz.attempts.map((a) => `${a.score}/${a.totalQuestions} (${formatDateTime(a.submittedAt)})`).join(' · ')}
              </div>
            ) : null}

            <form className="form" onSubmit={(e) => handleSubmit(e, quiz)}>
              {quiz.questions.map((q, idx) => (
                <div key={q.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.9rem' }}>
                  <strong>{idx + 1}. {q.questionText}</strong>
                  <div style={{ display: 'grid', gap: '0.4rem', marginTop: '0.5rem' }}>
                    {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                      const text = opt === 'A' ? q.optionA : opt === 'B' ? q.optionB : opt === 'C' ? q.optionC : q.optionD
                      return (
                        <label key={opt} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 400 }}>
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt}
                            checked={answers[q.id] === opt}
                            disabled={!isStudent}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          />
                          <span><strong>{opt}.</strong> {text}</span>
                          {!isStudent && q.correctOption === opt ? <Badge value="APPROVED" label="Correct" /> : null}
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}
              {isStudent ? (
                <div className="form-actions">
                  <Button type="submit" loading={submitting}>Submit quiz</Button>
                </div>
              ) : null}
            </form>
          </div>
        )}
      </Loader>
    </Card>
  )
}

export function CourseDetailPage() {
  const { id } = useParams()
  const courseId = Number(id)
  const user = useCurrentUser()
  const canManage = user.role === 'lecturer' || user.role === 'admin'

  const state = useApi(() => coursesApi.detail(courseId), [courseId])
  const [activeQuizId, setActiveQuizId] = useState<number | null>(null)
  const [topicFilter, setTopicFilter] = useState<string>('ALL')
  const [modal, setModal] = useState<ModalMode>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  // Topic form
  const [topicName, setTopicName] = useState('')
  const [addingTopic, setAddingTopic] = useState(false)

  // Content form (material, live class, recording)
  const [platform, setPlatform] = useState('ZOOM')
  const [contentTitle, setContentTitle] = useState('')
  const [contentDesc, setContentDesc] = useState('')
  const [contentUrl, setContentUrl] = useState('')
  const [contentTopicId, setContentTopicId] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [contentFile, setContentFile] = useState<File | null>(null)
  const [addingContent, setAddingContent] = useState(false)

  // Quiz builder form
  const [quizTitle, setQuizTitle] = useState('')
  const [quizDesc, setQuizDesc] = useState('')
  const [quizTopicId, setQuizTopicId] = useState('')
  const [quizTime, setQuizTime] = useState('15')
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQuestion()])
  const [addingQuiz, setAddingQuiz] = useState(false)

  const openContentModal = (type: 'MATERIAL' | 'LIVE_CLASS' | 'RECORDING') => {
    setErr(null)
    setContentTitle('')
    setContentDesc('')
    setContentUrl('')
    setScheduledAt('')
    setContentFile(null)
    setContentTopicId(topicFilter !== 'ALL' && topicFilter !== 'GENERAL' ? topicFilter : '')
    if (type === 'LIVE_CLASS') setPlatform('ZOOM')
    else if (type === 'RECORDING') setPlatform('YOUTUBE')
    setModal(type)
  }

  const openQuizModal = () => {
    setErr(null)
    setQuizTitle('')
    setQuizDesc('')
    setQuizTopicId(topicFilter !== 'ALL' && topicFilter !== 'GENERAL' ? topicFilter : '')
    setQuizTime('15')
    setQuestions([emptyQuestion()])
    setModal('QUIZ')
  }

  const openTopicModal = () => {
    setErr(null)
    setTopicName('')
    setModal('TOPIC')
  }

  const handleAddTopic = async (e: FormEvent) => {
    e.preventDefault()
    if (!topicName.trim()) return
    setAddingTopic(true)
    setErr(null)
    try {
      await coursesApi.addTopic(courseId, topicName)
      setTopicName('')
      setModal(null)
      setMsg('Topic added.')
      state.reload()
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to add topic.')
    } finally {
      setAddingTopic(false)
    }
  }

  const handleAddContent = async (e: FormEvent) => {
    e.preventDefault()
    if (modal !== 'MATERIAL' && modal !== 'LIVE_CLASS' && modal !== 'RECORDING') return
    setAddingContent(true)
    setErr(null)
    setMsg(null)
    try {
      const form = new FormData()
      form.append('itemType', modal)
      if (modal !== 'MATERIAL') form.append('platform', platform)
      form.append('title', contentTitle)
      if (contentDesc.trim()) form.append('description', contentDesc.trim())
      if (contentUrl.trim()) form.append('url', contentUrl.trim())
      if (contentTopicId) form.append('topicId', contentTopicId)
      if (scheduledAt) form.append('scheduledAt', new Date(scheduledAt).toISOString())
      if (contentFile) form.append('file', contentFile)

      await coursesApi.addContent(courseId, form)
      setModal(null)
      setMsg(
        modal === 'LIVE_CLASS' ? 'Live class added.' : modal === 'RECORDING' ? 'Recording added.' : 'Material added.',
      )
      state.reload()
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to add item.')
    } finally {
      setAddingContent(false)
    }
  }

  const handleDeleteContent = async (contentId: number) => {
    await coursesApi.deleteContent(courseId, contentId)
    state.reload()
  }

  const handleAddQuiz = async (e: FormEvent) => {
    e.preventDefault()
    setAddingQuiz(true)
    setErr(null)
    setMsg(null)
    try {
      await coursesApi.createQuiz(courseId, {
        title: quizTitle,
        description: quizDesc || undefined,
        topicId: quizTopicId ? Number(quizTopicId) : null,
        timeLimitMinutes: Number(quizTime || 15),
        questions,
      })
      setModal(null)
      setMsg('Quiz created.')
      state.reload()
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to create quiz.')
    } finally {
      setAddingQuiz(false)
    }
  }

  const handleDeleteQuiz = async (quizId: number) => {
    await coursesApi.deleteQuiz(courseId, quizId)
    if (activeQuizId === quizId) setActiveQuizId(null)
    state.reload()
  }

  const matchesTopic = (topicId: number | null) => {
    if (topicFilter === 'ALL') return true
    if (topicFilter === 'GENERAL') return topicId === null
    return String(topicId) === topicFilter
  }

  const renderSection = (course: CourseDetail, type: 'MATERIAL' | 'LIVE_CLASS' | 'RECORDING', emptyTitle: string) => {
    const items = course.contents.filter((c) => c.itemType === type && matchesTopic(c.topicId))
    if (items.length === 0) return <EmptyState title={emptyTitle} />
    return (
      <ul className="list">
        {items.map((item) => (
          <li key={item.id} style={{ alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <strong>{item.title}</strong>
                {item.platform ? (
                  <Badge value="student" label={PLATFORM_LABELS[item.platform] ?? item.platform} />
                ) : null}
                <Badge value="DRAFT" label={item.topicName ?? 'General'} />
              </div>
              {item.description ? <p className="muted">{item.description}</p> : null}
              <small className="muted">
                {item.scheduledAt ? `Scheduled: ${formatDateTime(item.scheduledAt)} · ` : ''}
                Added {formatDateTime(item.createdAt)}
              </small>
            </div>
            <div className="page-actions">
              {item.fileName ? (
                <a className="btn btn-secondary" href={coursesApi.materialUrl(course.id, item.id)} target="_blank" rel="noreferrer">
                  Download {item.fileName}
                </a>
              ) : null}
              {item.url ? (
                <a className="btn btn-primary" href={item.url} target="_blank" rel="noreferrer">
                  {type === 'LIVE_CLASS' ? 'Join live class' : type === 'RECORDING' ? 'Watch recording' : 'Open link'}
                </a>
              ) : null}
              {canManage ? (
                <Button variant="ghost" onClick={() => handleDeleteContent(item.id)}>Delete</Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <Loader state={state}>
      {(course) => {
        const visibleQuizzes = course.quizzes.filter((q) => matchesTopic(q.topicId))
        return (
          <div className="stack">
            <PageHeader
              title={`${course.courseCode} — ${course.title}`}
              subtitle={`${course.subjectName} · Lecturer: ${course.lecturerName}${course.semester ? ` · ${course.semester}` : ''}`}
              actions={
                <div className="page-actions" style={{ alignItems: 'center' }}>
                  <select
                    aria-label="Filter by topic"
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                    style={{ padding: '0.45rem 0.65rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}
                  >
                    <option value="ALL">All topics</option>
                    <option value="GENERAL">General (no topic)</option>
                    {course.topics.map((t) => <option key={t.id} value={String(t.id)}>{t.name}</option>)}
                  </select>
                  <Link className="btn btn-secondary" to="/courses">Back to courses</Link>
                </div>
              }
            />

            {err && !modal ? <Alert kind="error">{err}</Alert> : null}
            {msg ? <Alert kind="success">{msg}</Alert> : null}

            {activeQuizId ? (
              <QuizRunner
                courseId={course.id}
                quizId={activeQuizId}
                onClose={() => setActiveQuizId(null)}
                onCompleted={state.reload}
              />
            ) : null}

            <div className="grid-2">
              <Card
                title="Course materials"
                actions={canManage ? <Button onClick={() => openContentModal('MATERIAL')}>+ Add material</Button> : undefined}
              >
                {renderSection(course, 'MATERIAL', 'No materials uploaded yet')}
              </Card>

              <Card
                title="Live classes"
                actions={canManage ? <Button onClick={() => openContentModal('LIVE_CLASS')}>+ Add live class</Button> : undefined}
              >
                {renderSection(course, 'LIVE_CLASS', 'No live class links scheduled')}
              </Card>
            </div>

            <div className="grid-2">
              <Card
                title="Class recordings"
                actions={canManage ? <Button onClick={() => openContentModal('RECORDING')}>+ Add recording</Button> : undefined}
              >
                {renderSection(course, 'RECORDING', 'No recordings added yet')}
              </Card>

              <Card
                title="Quizzes"
                actions={canManage ? <Button onClick={openQuizModal}>+ Add quiz</Button> : undefined}
              >
                {visibleQuizzes.length === 0 ? (
                  <EmptyState title="No quizzes yet" />
                ) : (
                  <ul className="list">
                    {visibleQuizzes.map((q) => {
                      const topicName = q.topicId ? course.topics.find((t) => t.id === q.topicId)?.name : null
                      return (
                        <li key={q.id}>
                          <div>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                              <strong>{q.title}</strong>
                              <Badge value="DRAFT" label={topicName ?? 'General'} />
                            </div>
                            <p className="muted">{q.questionCount} questions · {q.timeLimitMinutes} min</p>
                          </div>
                          <div className="page-actions">
                            <Button onClick={() => setActiveQuizId(q.id)}>
                              {canManage ? 'Preview' : 'Take quiz'}
                            </Button>
                            {canManage ? (
                              <Button variant="ghost" onClick={() => handleDeleteQuiz(q.id)}>Delete</Button>
                            ) : null}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </Card>
            </div>

            <Card
              title="Course topics"
              actions={canManage ? <Button variant="secondary" onClick={openTopicModal}>+ Add topic</Button> : undefined}
            >
              {course.topics.length === 0 ? (
                <EmptyState title="No topics yet" />
              ) : (
                <ul className="list">
                  {course.topics.map((t) => (
                    <li key={t.id}>
                      <span><strong>{t.orderNo}.</strong> {t.name}</span>
                      <Button variant="ghost" onClick={() => setTopicFilter(String(t.id))}>Filter</Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {(modal === 'MATERIAL' || modal === 'LIVE_CLASS' || modal === 'RECORDING') ? (
              <Modal
                title={
                  modal === 'MATERIAL'
                    ? 'Add course material'
                    : modal === 'LIVE_CLASS'
                      ? 'Add live class link'
                      : 'Add class recording'
                }
                onClose={() => setModal(null)}
              >
                {err ? <Alert kind="error">{err}</Alert> : null}
                <form className="form" onSubmit={handleAddContent}>
                  <SelectField label="Topic" value={contentTopicId} onChange={(e) => setContentTopicId(e.target.value)}>
                    <option value="">General course (no topic)</option>
                    {course.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </SelectField>

                  {modal === 'LIVE_CLASS' ? (
                    <SelectField label="Live class platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                      <option value="ZOOM">Zoom</option>
                      <option value="GOOGLE_MEET">Google Meet</option>
                      <option value="TEAMS">Microsoft Teams</option>
                      <option value="YOUTUBE_LIVE">YouTube Live</option>
                      <option value="OTHER">Other</option>
                    </SelectField>
                  ) : modal === 'RECORDING' ? (
                    <SelectField label="Recording platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                      <option value="YOUTUBE">YouTube</option>
                      <option value="GOOGLE_DRIVE">Google Drive</option>
                      <option value="OTHER">Other</option>
                    </SelectField>
                  ) : null}

                  <TextField
                    label="Title"
                    required
                    value={contentTitle}
                    onChange={(e) => setContentTitle(e.target.value)}
                    placeholder={
                      modal === 'MATERIAL'
                        ? 'e.g. Week 1 Lecture Notes'
                        : modal === 'LIVE_CLASS'
                          ? 'e.g. Monday Live Lecture'
                          : 'e.g. Week 1 Session Recording'
                    }
                  />
                  <TextField label="Description (optional)" value={contentDesc} onChange={(e) => setContentDesc(e.target.value)} />
                  <TextField
                    label={modal === 'MATERIAL' ? 'External URL (optional if uploading a file)' : 'Meeting / Video URL'}
                    required={modal !== 'MATERIAL'}
                    value={contentUrl}
                    onChange={(e) => setContentUrl(e.target.value)}
                    placeholder="https://..."
                  />
                  {modal === 'MATERIAL' ? (
                    <div className="field">
                      <label htmlFor="modal-material-file">Upload file (PDF, DOCX, PPTX, ZIP, image — max 20 MB)</label>
                      <input id="modal-material-file" type="file" onChange={(e) => setContentFile(e.target.files?.[0] ?? null)} />
                    </div>
                  ) : (
                    <TextField
                      label="Date & time (optional)"
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                    />
                  )}
                  <div className="form-actions">
                    <Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
                    <Button type="submit" loading={addingContent}>Save</Button>
                  </div>
                </form>
              </Modal>
            ) : null}

            {modal === 'TOPIC' ? (
              <Modal title="Add course topic" onClose={() => setModal(null)}>
                {err ? <Alert kind="error">{err}</Alert> : null}
                <form className="form" onSubmit={handleAddTopic}>
                  <TextField
                    label="Topic name"
                    required
                    value={topicName}
                    onChange={(e) => setTopicName(e.target.value)}
                    placeholder="e.g. Chapter 1: Introduction"
                  />
                  <div className="form-actions">
                    <Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
                    <Button type="submit" loading={addingTopic}>Add topic</Button>
                  </div>
                </form>
              </Modal>
            ) : null}

            {modal === 'QUIZ' ? (
              <Modal title="Create quiz" onClose={() => setModal(null)}>
                {err ? <Alert kind="error">{err}</Alert> : null}
                <form className="form" onSubmit={handleAddQuiz}>
                  <div className="form-row">
                    <TextField label="Quiz title" required value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} placeholder="e.g. Week 1 Check-in Quiz" />
                    <TextField label="Time limit (minutes)" type="number" min="1" max="180" required value={quizTime} onChange={(e) => setQuizTime(e.target.value)} />
                  </div>
                  <SelectField label="Topic" value={quizTopicId} onChange={(e) => setQuizTopicId(e.target.value)}>
                    <option value="">General course (no topic)</option>
                    {course.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </SelectField>
                  <TextArea label="Description (optional)" value={quizDesc} onChange={(e) => setQuizDesc(e.target.value)} />

                  {questions.map((q, idx) => (
                    <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <strong>Question {idx + 1}</strong>
                        {questions.length > 1 ? (
                          <Button type="button" variant="ghost" onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}>Remove</Button>
                        ) : null}
                      </div>
                      <div className="form">
                        <TextField
                          label="Question"
                          required
                          value={q.questionText}
                          onChange={(e) => setQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, questionText: e.target.value } : item)))}
                        />
                        <div className="form-row">
                          <TextField label="Option A" required value={q.optionA} onChange={(e) => setQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, optionA: e.target.value } : item)))} />
                          <TextField label="Option B" required value={q.optionB} onChange={(e) => setQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, optionB: e.target.value } : item)))} />
                          <TextField label="Option C" required value={q.optionC} onChange={(e) => setQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, optionC: e.target.value } : item)))} />
                          <TextField label="Option D" required value={q.optionD} onChange={(e) => setQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, optionD: e.target.value } : item)))} />
                        </div>
                        <SelectField
                          label="Correct option"
                          value={q.correctOption}
                          onChange={(e) => setQuestions((prev) => prev.map((item, i) => (i === idx ? { ...item, correctOption: e.target.value as 'A' | 'B' | 'C' | 'D' } : item)))}
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </SelectField>
                      </div>
                    </div>
                  ))}

                  <div className="form-actions">
                    <Button type="button" variant="secondary" onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}>
                      + Add question
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
                    <Button type="submit" loading={addingQuiz}>Save quiz</Button>
                  </div>
                </form>
              </Modal>
            ) : null}
          </div>
        )
      }}
    </Loader>
  )
}
