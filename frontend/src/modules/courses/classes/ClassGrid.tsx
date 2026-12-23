import { Loader } from '../../../components/Loader'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import { packagesApi } from '../api/packagesApi'
import { ClassCard } from './ClassCard'
import { OpenLessonsCard } from './OpenLessonsCard'

/** The classes of one lecturer's course as cards, and a card for the lessons without a month. */
export function ClassGrid({ course, student }: { course: CourseDetail; student: boolean }) {
  const classes = useApi(() => packagesApi.packages(course.id), [course.id])
  // A student sees the last card only when there is something in it.
  const showOpen = !student || course.topics.some((topic) => !topic.packageId)
  return (
    <Loader state={classes}>
      {(list) => (
        <Stagger className="course-grid">
          {list.map((item) => (
            <StaggerItem key={item.id}>
              <ClassCard item={item} course={course} student={student} />
            </StaggerItem>
          ))}
          {showOpen ? (
            <StaggerItem>
              <OpenLessonsCard course={course} />
            </StaggerItem>
          ) : null}
        </Stagger>
      )}
    </Loader>
  )
}
