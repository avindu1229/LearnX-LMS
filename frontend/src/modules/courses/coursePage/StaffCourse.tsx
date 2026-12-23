import { useState } from 'react'
import { Alert } from '../../../components/Messages'
import { Tabs } from '../../../components/Tabs'
import { PricingPanel } from '../../engagement/marketplace/PricingPanel'
import type { CourseDetail } from '../api/coursesApi'
import { CourseLessons } from '../classes/CourseLessons'
import { usePlace } from '../classes/usePlace'
import { MaterialViewer } from '../materials/MaterialViewer'
import { CourseHeader } from './CourseHeader'
import { ReadyForStudents } from './ReadyForStudents'
import { StudentsTab } from './StudentsTab'

/** The tabs of the course page. */
type Tab = 'lessons' | 'students' | 'pricing'

/** The course page for its lecturer, who manages the content, and for an admin, who can only look. */
export function StaffCourse({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const manage = course.isOwner
  const [tab, setTab] = useState<Tab>('lessons')
  const { materialId, openMaterial } = usePlace()
  const tabs: { value: Tab; label: string }[] = [
    { value: 'lessons', label: 'Lessons' },
    { value: 'students', label: `Students (${course.studentCount})` },
  ]
  if (manage) tabs.push({ value: 'pricing', label: 'Monthly prices' })
  return (
    <>
      <CourseHeader course={course} onChange={onChange} />
      {course.hiddenReason ? (
        <Alert>An admin has hidden this course from students. Reason: {course.hiddenReason}</Alert>
      ) : null}
      {manage ? null : (
        <Alert kind="info">
          You can look at this course. Only {course.lecturer.fullName} can change its content.
        </Alert>
      )}
      {manage && !course.hiddenReason ? (
        <ReadyForStudents
          course={course}
          tab={tab}
          onOpenLessons={() => setTab('lessons')}
          onOpenPrices={() => setTab('pricing')}
          onChange={onChange}
        />
      ) : null}
      <Tabs value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'lessons' ? (
        <CourseLessons course={course} version={0} onChange={onChange} />
      ) : tab === 'students' ? (
        <StudentsTab courseId={course.id} showInsight={manage} />
      ) : (
        <PricingPanel courseId={course.id} />
      )}
      <MaterialViewer id={materialId} student={false} onClose={() => openMaterial(null)} />
    </>
  )
}
