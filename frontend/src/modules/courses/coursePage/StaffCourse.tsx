import { useState } from 'react'
import { Alert } from '../../../components/Messages'
import { Tabs } from '../../../components/Tabs'
import type { CourseDetail } from '../api/coursesApi'
import { CourseLessons } from '../classes/CourseLessons'
import { usePlace } from '../classes/usePlace'
import { usePrices } from '../classes/usePrices'
import { MaterialViewer } from '../materials/MaterialViewer'
import { CourseHeader } from './CourseHeader'
import { CourseSettings } from './CourseSettings'
import { SaleSteps } from './SaleSteps'
import { StudentsTab } from './StudentsTab'

/** The course page for its lecturer, who manages the content, and for an admin, who can only look. */
export function StaffCourse({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const manage = course.isOwner
  const [tab, setTab] = useState<'lessons' | 'students' | 'settings'>('lessons')
  const { materialId, openMaterial } = usePlace()
  const prices = usePrices(course, manage)
  const canSell = manage && !course.hiddenReason
  return (
    <>
      <CourseHeader course={course} />
      {course.hiddenReason ? (
        <Alert>An admin has hidden this course from students. Reason: {course.hiddenReason}</Alert>
      ) : null}
      {manage ? null : (
        <Alert kind="info">
          You can look at this course. Only {course.lecturer.fullName} can change its content.
        </Alert>
      )}
      {canSell && prices ? <SaleSteps course={course} prices={prices.rows} onChange={onChange} /> : null}
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'lessons', label: 'Months and lessons' },
          { value: 'students', label: `Students (${course.studentCount})` },
          ...(manage ? [{ value: 'settings' as const, label: 'Settings' }] : []),
        ]}
      />
      {tab === 'lessons' ? (
        <CourseLessons course={course} version={0} prices={prices} onChange={onChange} />
      ) : tab === 'students' ? (
        <StudentsTab courseId={course.id} showInsight={manage} />
      ) : (
        <CourseSettings course={course} onChange={onChange} />
      )}
      <MaterialViewer id={materialId} student={false} onClose={() => openMaterial(null)} />
    </>
  )
}
