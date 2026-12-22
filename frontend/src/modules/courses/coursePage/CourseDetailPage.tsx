import { useState } from 'react'
import { useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { Tabs } from '../../../components/Tabs'
import { useApi } from '../../../lib/useApi'
import { PricingPanel } from '../../engagement/marketplace/PricingPanel'
import { type CourseDetail, coursesApi } from '../api/coursesApi'
import { ContentTab } from './ContentTab'
import { CourseHeader } from './CourseHeader'
import { CourseStats } from './CourseStats'
import { EditCourseModal } from './EditCourseModal'
import { StudentsTab } from './StudentsTab'
import { useCourseStatus } from './useCourseStatus'

/** The tabs of the course page. */
type Tab = 'content' | 'students' | 'pricing'

/** Module 2: one course. Students study it; the owner lecturer (or an admin) manages topics, materials and students. */
export function CourseDetailPage() {
  const { courseId } = useParams()
  const id = Number(courseId)
  const course = useApi(() => coursesApi.course(id), [id])
  return <Loader state={course}>{(c) => <CourseView course={c} onChange={course.reload} />}</Loader>
}

/** The course page: title, numbers and tabs. */
function CourseView({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const user = useCurrentUser()
  const manage = course.isOwner || user.role === 'admin'
  const [tab, setTab] = useState<Tab>('content')
  const [editing, setEditing] = useState(false)
  const { busy, setStatus } = useCourseStatus(course, onChange)
  return (
    <>
      <CourseHeader
        course={course}
        manage={manage}
        setEditing={setEditing}
        busy={busy}
        setStatus={setStatus}
      />
      <CourseStats course={course} />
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
      <EditCourseModal
        editing={editing}
        setEditing={setEditing}
        course={course}
        user={user}
        onChange={onChange}
      />
    </>
  )
}
