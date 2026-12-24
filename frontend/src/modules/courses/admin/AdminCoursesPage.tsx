import { Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { Modal } from '../../../components/Modal'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { coursesApi } from '../api/coursesApi'
import { AddCourseCard } from './AddCourseCard'
import { CourseTotals } from './CourseTotals'
import { EnrollForm } from './EnrollForm'
import { NeedsLookCard } from './NeedsLookCard'
import { SubjectCard } from './SubjectCard'
import { SubjectModal } from './SubjectModal'

/**
 * Module 2 (admin): every course, for example Physics. In the code a course is called a subject.
 * An admin creates courses and opens one to choose its lecturers. The lecturers manage the content.
 */
export function AdminCoursesPage() {
  const navigate = useNavigate()
  const subjects = useApi(coursesApi.subjects, [])
  const overview = useApi(courseAdminApi.overview, [])
  const [enrolling, setEnrolling] = useState(false)
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageHeader
        title="Courses"
        subtitle="Create a course, then open it to choose its lecturers and their classes."
        actions={
          <>
            <Button variant="secondary" onClick={() => setEnrolling(true)}>
              <UserPlus size={16} /> Activate a student
            </Button>
            <Button onClick={() => setCreating(true)}>
              <Plus size={16} /> New course
            </Button>
          </>
        }
      />
      <CourseTotals overview={overview} />
      <Loader state={subjects}>
        {(list) => (
          <Stagger className="course-grid">
            {list.map((subject) => (
              <StaggerItem key={subject.id}>
                <SubjectCard subject={subject} />
              </StaggerItem>
            ))}
            <StaggerItem>
              <AddCourseCard text="For example Physics or Chemistry" onClick={() => setCreating(true)} />
            </StaggerItem>
          </Stagger>
        )}
      </Loader>
      <NeedsLookCard overview={overview} />
      <SubjectModal
        open={creating}
        onClose={() => setCreating(false)}
        // The next step is to choose a lecturer, so the new course opens at once.
        onSaved={(subject) => navigate(`/admin/courses/${subject.id}`)}
      />
      <Modal open={enrolling} title="Activate a course for a student" onClose={() => setEnrolling(false)}>
        <EnrollForm
          onDone={() => {
            setEnrolling(false)
            subjects.reload()
            overview.reload()
          }}
        />
      </Modal>
    </>
  )
}
