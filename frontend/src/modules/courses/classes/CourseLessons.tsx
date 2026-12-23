import { useCurrentUser } from '../../../app/AuthContext'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import { packagesApi } from '../api/packagesApi'
import { NoTopics } from '../coursePage/NoTopics'
import { OpenLessons } from '../month/OpenLessons'
import { ClassCards } from './ClassCards'
import { ClassMonths } from './ClassMonths'
import { usePlace } from './usePlace'

/** What CourseLessons needs. A new `version` loads everything again, for example after a lesson is marked as done. */
type CourseLessonsProps = {
  course: CourseDetail
  version: number
  /** Tells the course page that the lecturer changed something. */
  onChange?: () => void
}

/** Module 2: the lessons of a course on one page. Choose a class, choose a month, and see its lessons below. */
export function CourseLessons({ course, version, onChange }: CourseLessonsProps) {
  const student = useCurrentUser().role === 'student'
  const place = usePlace()
  const classes = useApi(() => packagesApi.packages(course.id), [course.id, version])
  const changed = () => {
    classes.reload()
    onChange?.()
  }
  // A student sees "For every student" only when there is something in it.
  const showOpen = !student || course.topics.some((topic) => !topic.packageId)
  return (
    <Loader state={classes}>
      {(list) => {
        // The class in the address, or the first class with an open month, or the first class.
        const item =
          place.classId === 'open'
            ? undefined
            : (list.find((c) => c.id === place.classId) ?? list.find((c) => c.openMonthCount > 0) ?? list[0])
        if (!item && !showOpen) return <NoTopics />
        return (
          <div className="stack">
            <ClassCards
              courseId={course.id}
              classes={list}
              chosen={item?.id ?? 'open'}
              showOpen={showOpen}
              student={student}
              canAsk={course.isOwner}
              onChoose={place.chooseClass}
            />
            {item ? (
              <ClassMonths key={item.id} classId={item.id} version={version} onChange={changed} />
            ) : (
              <OpenLessons courseId={course.id} version={version} onChange={changed} />
            )}
          </div>
        )
      }}
    </Loader>
  )
}
