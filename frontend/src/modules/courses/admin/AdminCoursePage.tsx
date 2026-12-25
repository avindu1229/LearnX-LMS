import { useState } from 'react'
import { useParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { useApi } from '../../../lib/useApi'
import { courseAdminApi } from '../api/courseAdminApi'
import { type CourseSummary, coursesApi } from '../api/coursesApi'
import { AssignCard } from './AssignCard'
import { AssignLecturerModal } from './AssignLecturerModal'
import { EditCourseModal } from './EditCourseModal'
import { HideCourseModal } from './HideCourseModal'
import { LecturerCard } from './LecturerCard'
import { SubjectHeader } from './SubjectHeader'

/** Module 2 (admin): one course, with its lecturers and the classes of each lecturer. */
export function AdminCoursePage() {
  const subjectId = Number(useParams().subjectId)
  const subjects = useApi(coursesApi.subjects, [])
  const courses = useApi(
    () => courseAdminApi.adminCourses({ subjectId, page: 1, pageSize: 100 }),
    [subjectId],
  )
  // The windows that can be open: assign a lecturer, change the details, hide.
  const [assigning, setAssigning] = useState(false)
  const [editing, setEditing] = useState<CourseSummary | null>(null)
  const [hiding, setHiding] = useState<CourseSummary | null>(null)
  const reload = () => {
    subjects.reload()
    courses.reload()
  }
  return (
    <Loader state={subjects}>
      {(list) => {
        const subject = list.find((s) => s.id === subjectId)
        if (!subject) return <EmptyState title="This course does not exist" />
        return (
          <div className="stack admin-course">
            <SubjectHeader
              subject={subject}
              topicCount={courses.data?.items.reduce((sum, c) => sum + c.topicCount, 0) ?? 0}
              onChanged={reload}
              onAssign={() => setAssigning(true)}
            />
            <Loader state={courses}>
              {(page) => (
                <section className="stack">
                  <h2 className="section-title">Lecturers and their classes</h2>
                  <Stagger className="lecturer-grid">
                    {page.items.map((course) => (
                      <StaggerItem key={course.id}>
                        <LecturerCard
                          course={course}
                          onEdit={() => setEditing(course)}
                          onHide={() => setHiding(course)}
                          onChanged={reload}
                        />
                      </StaggerItem>
                    ))}
                    <StaggerItem>
                      <AssignCard first={page.items.length === 0} onClick={() => setAssigning(true)} />
                    </StaggerItem>
                  </Stagger>
                </section>
              )}
            </Loader>
            <AssignLecturerModal
              open={assigning}
              subject={subject}
              onClose={() => setAssigning(false)}
              onAssigned={reload}
            />
            <EditCourseModal course={editing} onClose={() => setEditing(null)} onSaved={reload} />
            <HideCourseModal course={hiding} onClose={() => setHiding(null)} onHidden={reload} />
          </div>
        )
      }}
    </Loader>
  )
}
