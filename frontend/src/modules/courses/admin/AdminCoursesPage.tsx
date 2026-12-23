import { Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import type { CourseSummary } from '../api/coursesApi'
import { CourseGallery } from './CourseGallery'
import { CourseTotals } from './CourseTotals'
import { EnrollForm } from './EnrollForm'
import { HideCourseModal } from './HideCourseModal'
import { NeedsLookCard } from './NeedsLookCard'
import { NewCourseModal } from './NewCourseModal'
import { SubjectBar } from './SubjectBar'

/**
 * Module 2 (admin): watch every course. An admin manages the subjects, opens new courses for
 * lecturers and can hide a course, but does not edit it. The content belongs to the lecturer.
 */
export function AdminCoursesPage() {
  const [subjectId, setSubjectId] = useState<number | undefined>()
  const overview = useApi(courseAdminApi.overview, [])
  const [enrolling, setEnrolling] = useState(false)
  const [creating, setCreating] = useState(false)
  const [hiding, setHiding] = useState<CourseSummary | null>(null)
  // Changes when something was saved, so the course list loads again.
  const [version, setVersion] = useState(0)
  const reload = () => {
    overview.reload()
    setVersion(version + 1)
  }

  return (
    <>
      <PageHeader
        title="Subjects & courses"
        subtitle="Open courses and choose who teaches them. The lecturer adds the topics and materials."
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
      <CourseTotals overview={overview} />
      <NeedsLookCard overview={overview} />
      <SubjectBar subjectId={subjectId} setSubjectId={setSubjectId} />
      <CourseGallery
        key={subjectId ?? 'all'}
        subjectId={subjectId}
        version={version}
        onNew={() => setCreating(true)}
        onHide={setHiding}
        onChanged={reload}
      />
      <NewCourseModal
        key={`new-${subjectId}`}
        open={creating}
        subjectId={subjectId}
        onClose={() => setCreating(false)}
        onCreated={reload}
      />
      <HideCourseModal course={hiding} onClose={() => setHiding(null)} onHidden={reload} />
      <Modal open={enrolling} title="Enrol a student" onClose={() => setEnrolling(false)}>
        <EnrollForm
          onDone={() => {
            setEnrolling(false)
            reload()
          }}
        />
      </Modal>
    </>
  )
}
