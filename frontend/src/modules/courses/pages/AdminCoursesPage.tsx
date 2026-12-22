import { Library, Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Modal } from '../../../components/Modal'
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
  TextField,
} from '../../../components/ui'
import { formatLkr } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { identityApi } from '../../identity/api'
import { coursesApi, type Subject } from '../api'
import { CourseForm } from '../components/CourseForm'

/** Module 2 (admin): subjects, every course, assigning lecturers and enrolling a student by hand. */
export function AdminCoursesPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const courses = useApi(() => coursesApi.adminCourses({ search, status, page }), [search, status, page])
  const subjects = useApi(coursesApi.subjects, [])
  const [creating, setCreating] = useState(false)
  const [subjectForm, setSubjectForm] = useState<{ open: boolean; subject?: Subject }>({ open: false })
  const [enrolling, setEnrolling] = useState(false)

  const deleteSubject = async (s: Subject) => {
    if (!window.confirm(`Delete subject "${s.name}"?`)) return
    try {
      await coursesApi.deleteSubject(s.id)
      subjects.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader
        title="Subjects & courses"
        subtitle="The academic structure: Subject → Course → Topic → Material."
        actions={
          <>
            <Button variant="secondary" onClick={() => setEnrolling(true)}>
              <UserPlus size={16} /> Enrol a student
            </Button>
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} /> New course
            </Button>
          </>
        }
      />
      <div className="grid-2" style={{ gridTemplateColumns: 'minmax(260px, 1fr) 3fr' }}>
        <Card
          title="Subjects"
          icon={Library}
          actions={
            <Button className="btn-sm" onClick={() => setSubjectForm({ open: true })}>
              <Plus size={14} /> Add
            </Button>
          }
        >
          <Loader state={subjects}>
            {(list) => (
              <ul className="list">
                {list.map((s) => (
                  <li key={s.id}>
                    <div className="list-main">
                      <strong>{s.name}</strong>
                      <span className="muted small">{s.courseCount} courses</span>
                    </div>
                    <span className="row">
                      <button
                        className="icon-btn"
                        aria-label="Edit subject"
                        onClick={() => setSubjectForm({ open: true, subject: s })}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label="Delete subject"
                        onClick={() => deleteSubject(s)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Loader>
        </Card>
        <Card title="All courses">
          <div className="toolbar">
            <TextField
              label="Search"
              name="search"
              placeholder="Title or code"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
            <SelectField
              label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </SelectField>
          </div>
          <Loader state={courses}>
            {(p) =>
              p.items.length === 0 ? (
                <EmptyState title="No courses found" />
              ) : (
                <>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Course</th>
                          <th>Subject</th>
                          <th>Lecturer</th>
                          <th>Students</th>
                          <th>Fee</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.items.map((c) => (
                          <tr key={c.id}>
                            <td className="mono">{c.courseCode}</td>
                            <td>
                              <Link to={`/courses/${c.id}`}>
                                <strong>{c.title}</strong>
                              </Link>
                            </td>
                            <td>{c.subject.name}</td>
                            <td>{c.lecturer.fullName}</td>
                            <td>{c.studentCount}</td>
                            <td>{formatLkr(c.priceLkr)}</td>
                            <td>
                              <Badge value={c.status} />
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
      </div>
      <Modal open={creating} title="New course" onClose={() => setCreating(false)} wide>
        <CourseForm admin onSaved={(c) => navigate(`/courses/${c.id}`)} />
      </Modal>
      <Modal
        open={subjectForm.open}
        title={subjectForm.subject ? 'Edit subject' : 'New subject'}
        onClose={() => setSubjectForm({ open: false })}
      >
        {subjectForm.open ? (
          <SubjectForm
            subject={subjectForm.subject}
            onSaved={() => {
              setSubjectForm({ open: false })
              subjects.reload()
            }}
          />
        ) : null}
      </Modal>
      <Modal open={enrolling} title="Enrol a student" onClose={() => setEnrolling(false)}>
        {enrolling ? (
          <EnrollForm
            onDone={() => {
              setEnrolling(false)
              courses.reload()
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}

function SubjectForm({ subject, onSaved }: { subject?: Subject; onSaved: () => void }) {
  const [name, setName] = useState(subject?.name ?? '')
  const [description, setDescription] = useState(subject?.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (subject) await coursesApi.updateSubject(subject.id, { name, description })
      else await coursesApi.createSubject({ name, description })
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <TextField
        label="Name"
        name="name"
        required
        minLength={2}
        maxLength={100}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Description"
        name="description"
        maxLength={500}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="form-actions">
        <Button type="submit">Save subject</Button>
      </div>
    </form>
  )
}

function EnrollForm({ onDone }: { onDone: () => void }) {
  const [search, setSearch] = useState('')
  const students = useApi(
    () => identityApi.users({ search, role: 'student', status: 'ACTIVE', page: 1 }),
    [search],
  )
  const courses = useApi(() => coursesApi.adminCourses({ status: 'PUBLISHED', page: 1 }), [])
  const [studentId, setStudentId] = useState(0)
  const [courseId, setCourseId] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await coursesApi.enroll(studentId, courseId)
      notify.success('Student enrolled and notified.')
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <Alert kind="info">
        Normally students join by paying. Use this for scholarships, testing or special cases.
      </Alert>
      <TextField
        label="Find student"
        name="search"
        placeholder="Name, email or number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <SelectField
        label="Student"
        value={studentId}
        onChange={(e) => setStudentId(Number(e.target.value))}
        required
      >
        <option value={0}>Choose…</option>
        {(students.data?.items ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.fullName} ({s.studentNumber})
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Course"
        value={courseId}
        onChange={(e) => setCourseId(Number(e.target.value))}
        required
      >
        <option value={0}>Choose…</option>
        {(courses.data?.items ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.courseCode} · {c.title}
          </option>
        ))}
      </SelectField>
      <div className="form-actions">
        <Button type="submit" disabled={!studentId || !courseId}>
          Enrol
        </Button>
      </div>
    </form>
  )
}
