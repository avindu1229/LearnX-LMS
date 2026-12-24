import { useState } from 'react'
import { Alert } from '../../../components/Messages'
import { Tabs } from '../../../components/Tabs'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'
import type { CourseDetail } from '../api/coursesApi'
import { CourseLessons } from '../classes/CourseLessons'
import { usePlace } from '../classes/usePlace'
import { MaterialViewer } from '../materials/MaterialViewer'
import { ArchiveCourse } from './ArchiveCourse'
import { CourseHeader } from './CourseHeader'
import { SaleSteps } from './SaleSteps'
import { StudentsTab } from './StudentsTab'

/** The course page for its lecturer, who manages the content, and for an admin, who can only look. */
export function StaffCourse({ course, onChange }: { course: CourseDetail; onChange: () => void }) {
  const manage = course.isOwner
  const [tab, setTab] = useState<'lessons' | 'students'>('lessons')
  const { materialId, openMaterial } = usePlace()
  const prices = useApi(
    () => (manage ? marketplaceApi.pricing(course.id) : Promise.resolve([])),
    [course.id, manage],
  )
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
      {canSell && prices.data ? <SaleSteps course={course} prices={prices.data} onChange={onChange} /> : null}
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'lessons', label: 'Months and lessons' },
          { value: 'students', label: `Students (${course.studentCount})` },
        ]}
      />
      {tab === 'lessons' ? (
        <CourseLessons
          course={course}
          version={0}
          prices={
            manage
              ? { rows: prices.data ?? [], published: course.status === 'PUBLISHED', reload: prices.reload }
              : undefined
          }
          onChange={onChange}
        />
      ) : (
        <StudentsTab courseId={course.id} showInsight={manage} />
      )}
      {canSell && course.status === 'PUBLISHED' ? (
        <ArchiveCourse course={course} onChange={onChange} />
      ) : null}
      <MaterialViewer id={materialId} student={false} onClose={() => openMaterial(null)} />
    </>
  )
}
