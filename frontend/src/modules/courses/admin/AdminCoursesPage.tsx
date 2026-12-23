import { Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../../components/Button'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { coursesApi, type Subject } from '../api/coursesApi'
import { CourseForm } from '../courses/CourseForm'
import { CoursesCard } from './CoursesCard'
import { EnrollForm } from './EnrollForm'
import { type SubjectFormState, SubjectModal } from './SubjectModal'
import { SubjectsCard } from './SubjectsCard'

/** Module 2 (admin): subjects, every course, assigning lecturers and enrolling a student by hand. */
export function AdminCoursesPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const courses = useApi(() => courseAdminApi.adminCourses({ search, status, page }), [search, status, page])
  const subjects = useApi(coursesApi.subjects, [])
  const [creating, setCreating] = useState(false)
  const [subjectForm, setSubjectForm] = useState<SubjectFormState>({ open: false })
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
        <SubjectsCard setSubjectForm={setSubjectForm} subjects={subjects} deleteSubject={deleteSubject} />
        <CoursesCard
          search={search}
          setSearch={setSearch}
          setPage={setPage}
          status={status}
          setStatus={setStatus}
          courses={courses}
        />
      </div>
      <Modal open={creating} title="New course" onClose={() => setCreating(false)} wide>
        <CourseForm admin onSaved={(c) => navigate(`/courses/${c.id}`)} />
      </Modal>
      <SubjectModal subjectForm={subjectForm} setSubjectForm={setSubjectForm} subjects={subjects} />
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
