import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader, SelectField, TextArea, TextField } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { coursesApi } from './api'

export function CreateCoursePanel({ onCreated }: { onCreated: () => void }) {
  const user = useCurrentUser()
  const isAdmin = user.role === 'admin'

  const subjectsState = useApi(coursesApi.subjects, [])
  const lecturersState = useApi(() => (isAdmin ? coursesApi.lecturers() : Promise.resolve([])), [isAdmin])

  const [subjectId, setSubjectId] = useState('')
  const [lecturerId, setLecturerId] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [semester, setSemester] = useState('Term 1')
  const [academicYear, setAcademicYear] = useState('2026/2027')
  const [priceLkr, setPriceLkr] = useState('2500')
  const [status, setStatus] = useState('PUBLISHED')

  const [newSubject, setNewSubject] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleAddSubject = async () => {
    const name = newSubject.trim()
    if (name.length < 2) return
    setError(null)
    try {
      const created = await coursesApi.createSubject(name)
      setNewSubject('')
      setSubjectId(String(created.id))
      subjectsState.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create subject.')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const resolvedSubjectId = Number(subjectId || subjectsState.data?.[0]?.id || 0)
    if (!resolvedSubjectId) {
      setError('Please select or create a subject first.')
      return
    }
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const res = await coursesApi.createCourse({
        subjectId: resolvedSubjectId,
        lecturerId: isAdmin && lecturerId ? Number(lecturerId) : undefined,
        courseCode,
        title,
        description,
        semester,
        academicYear,
        priceLkr: Number(priceLkr || 0),
        status,
      })
      setMessage(`Course ${res.courseCode} created!`)
      setCourseCode('')
      setTitle('')
      setDescription('')
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create course.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Add new course">
      {error ? <Alert kind="error">{error}</Alert> : null}
      {message ? <Alert kind="success">{message}</Alert> : null}
      <form className="form" onSubmit={handleSubmit}>
        <div className="form-row">
          <Loader state={subjectsState}>
            {(subjects) => (
              <SelectField
                label="Subject"
                value={subjectId || String(subjects[0]?.id ?? '')}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </SelectField>
            )}
          </Loader>
          <div className="field">
            <label htmlFor="new-subject">Or create new subject</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="new-subject"
                placeholder="e.g. Computer Science"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
              />
              <Button type="button" variant="secondary" onClick={handleAddSubject}>Add</Button>
            </div>
          </div>
        </div>

        <div className="form-row">
          <TextField label="Course code" required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="e.g. CSC-101" />
          <TextField label="Course title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Introduction to Programming" />
          <TextField label="Price (LKR)" type="number" min="0" step="0.01" required value={priceLkr} onChange={(e) => setPriceLkr(e.target.value)} />
        </div>

        <div className="form-row">
          <TextField label="Semester / Period" value={semester} onChange={(e) => setSemester(e.target.value)} />
          <TextField label="Academic year" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
          <SelectField label="Initial status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="PUBLISHED">PUBLISHED (visible for registration)</option>
            <option value="DRAFT">DRAFT (hidden)</option>
          </SelectField>
          {isAdmin ? (
            <Loader state={lecturersState}>
              {(lecturers) => (
                <SelectField label="Assign lecturer" value={lecturerId} onChange={(e) => setLecturerId(e.target.value)}>
                  <option value="">Default (me)</option>
                  {lecturers.map((l) => (
                    <option key={l.id} value={l.id}>{l.fullName} ({l.email})</option>
                  ))}
                </SelectField>
              )}
            </Loader>
          ) : null}
        </div>

        <TextArea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Overview of what students will learn…" />
        <div className="form-actions">
          <Button type="submit" loading={saving}>Create course</Button>
        </div>
      </form>
    </Card>
  )
}

export function AdminCoursesPage() {
  const state = useApi(coursesApi.all, [])
  return (
    <>
      <PageHeader title="All Courses" subtitle="Create courses and manage materials, live classes, recordings, and quizzes." />
      <CreateCoursePanel onCreated={state.reload} />
      <Card title="Course directory">
        <Loader state={state}>
          {(courses) =>
            courses.length === 0 ? (
              <EmptyState title="No courses yet" />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Course</th>
                      <th>Subject</th>
                      <th>Lecturer</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.courseCode}</strong></td>
                        <td>{c.title}</td>
                        <td>{c.subjectName}</td>
                        <td>{c.lecturerName}</td>
                        <td>LKR {c.priceLkr.toLocaleString()}</td>
                        <td><Badge value={c.status} /></td>
                        <td><Link to={`/courses/${c.id}`}>Open &amp; manage</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loader>
      </Card>
    </>
  )
}
