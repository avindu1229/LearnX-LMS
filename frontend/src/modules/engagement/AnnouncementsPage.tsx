import { useState, type FormEvent } from 'react'
import { useCurrentUser } from '../../app/AuthContext'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader, SelectField, TextArea, TextField } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { coursesApi } from '../courses/api'
import { announcementsApi } from './api'

export function AnnouncementsPage() {
  const user = useCurrentUser()
  const isLecturer = user.role === 'lecturer'
  const isAdmin = user.role === 'admin'
  const canPost = isLecturer || isAdmin

  const listState = useApi(announcementsApi.list, [])
  const myCoursesState = useApi(() => (isLecturer ? coursesApi.mine() : isAdmin ? coursesApi.all() : Promise.resolve([])), [isLecturer, isAdmin])

  const [courseId, setCourseId] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [posting, setPosting] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    const resolvedCourseId = isLecturer
      ? Number(courseId || myCoursesState.data?.[0]?.id || 0)
      : courseId ? Number(courseId) : null

    if (isLecturer && !resolvedCourseId) {
      setError('Select a course to send the announcement to.')
      return
    }

    setPosting(true)
    setError(null)
    setFeedback(null)
    try {
      const res = await announcementsApi.create({
        courseId: resolvedCourseId,
        title,
        message,
      })
      setFeedback(`Announcement posted and sent to ${res.recipientCount} recipient(s) via in-app notification & email.`)
      setTitle('')
      setMessage('')
      listState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post announcement.')
    } finally {
      setPosting(false)
    }
  }

  const handleDelete = async (id: number) => {
    await announcementsApi.delete(id)
    listState.reload()
  }

  return (
    <>
      <PageHeader
        title="Announcements"
        subtitle={
          isLecturer
            ? 'Send course announcements to your enrolled students.'
            : isAdmin
              ? 'Send platform-wide or course-specific announcements.'
              : 'Important updates from your lecturers and platform administrators.'
        }
      />

      {error ? <Alert kind="error">{error}</Alert> : null}
      {feedback ? <Alert kind="success">{feedback}</Alert> : null}

      {canPost ? (
        <Card title="New announcement">
          <form className="form" onSubmit={handleCreate}>
            <Loader state={myCoursesState}>
              {(courses) => (
                <SelectField
                  label={isAdmin ? 'Target audience' : 'Course'}
                  value={courseId || (isLecturer ? String(courses[0]?.id ?? '') : '')}
                  onChange={(e) => setCourseId(e.target.value)}
                >
                  {isAdmin ? <option value="">Platform-wide (all active users)</option> : null}
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.courseCode} — {c.title}</option>
                  ))}
                </SelectField>
              )}
            </Loader>
            <TextField label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Live class rescheduled to 6:00 PM" />
            <TextArea label="Message" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your announcement…" />
            <div className="form-actions">
              <Button type="submit" loading={posting}>Send announcement</Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card title="Recent announcements">
        <Loader state={listState}>
          {(items) =>
            items.length === 0 ? (
              <EmptyState title="No announcements yet" />
            ) : (
              <div className="stack">
                {items.map((a) => (
                  <div key={a.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div>
                        <strong>{a.title}</strong>{' '}
                        <Badge value={a.courseCode ? 'student' : 'admin'} label={a.courseCode ? a.courseCode : 'Platform-wide'} />
                      </div>
                      <div className="page-actions">
                        <small className="muted">{a.authorName} · {formatDateTime(a.createdAt)}</small>
                        {(isAdmin || a.authorId === user.id) ? (
                          <Button variant="ghost" onClick={() => handleDelete(a.id)}>Delete</Button>
                        ) : null}
                      </div>
                    </div>
                    <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>{a.message}</p>
                  </div>
                ))}
              </div>
            )
          }
        </Loader>
      </Card>
    </>
  )
}
