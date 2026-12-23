import { useState } from 'react'
import { Alert } from '../../../components/Messages'
import { Tabs } from '../../../components/Tabs'
import { PricingPanel } from '../../engagement/marketplace/PricingPanel'
import type { CourseDetail } from '../api/coursesApi'
import { LiveClassesTab } from '../liveClasses/LiveClassesTab'
import { ContentTab } from './ContentTab'
import { CourseHeader } from './CourseHeader'
import { EditCourseModal } from './EditCourseModal'
import { PackagesTab } from './PackagesTab'
import { StudentsTab } from './StudentsTab'

/** The tabs of the course page. */
type Tab = 'content' | 'packages' | 'live' | 'students' | 'pricing'

/** The course page for its lecturer, who can change everything, and for an admin, who can only look. */
export function StaffCourse({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const manage = course.isOwner
  const [tab, setTab] = useState<Tab>('content')
  const [editing, setEditing] = useState(false)
  const tabs: { value: Tab; label: string }[] = [
    { value: 'content', label: 'Topics & materials' },
    { value: 'packages', label: 'Packages & months' },
    { value: 'live', label: 'Live classes' },
    { value: 'students', label: `Students (${course.studentCount})` },
  ]
  if (manage) tabs.push({ value: 'pricing', label: 'Monthly prices' })
  return (
    <>
      <CourseHeader course={course} onEdit={() => setEditing(true)} onChange={onChange} />
      {course.hiddenReason ? (
        <Alert>An admin has hidden this course from students. Reason: {course.hiddenReason}</Alert>
      ) : null}
      {manage ? null : (
        <Alert kind="info">You can look at this course. Only {course.lecturer.fullName} can change it.</Alert>
      )}
      <Tabs value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'content' ? (
        <ContentTab course={course} manage={manage} onChange={onChange} />
      ) : tab === 'packages' ? (
        <PackagesTab course={course} manage={manage} />
      ) : tab === 'live' ? (
        <LiveClassesTab courseId={course.id} manage={manage} />
      ) : tab === 'students' ? (
        <StudentsTab courseId={course.id} showInsight={manage} />
      ) : (
        <PricingPanel courseId={course.id} />
      )}
      <EditCourseModal editing={editing} setEditing={setEditing} course={course} onChange={onChange} />
    </>
  )
}
