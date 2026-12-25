import { useCurrentUser } from '../../../app/AuthContext'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import { type CoursePackage, packagesApi } from '../api/packagesApi'
import { NoTopics } from '../coursePage/NoTopics'
import { OpenLessons } from '../month/OpenLessons'
import { ClassCards } from './ClassCards'
import { ClassMonths } from './ClassMonths'
import type { MonthPrices } from './monthPrices'
import { usePlace } from './usePlace'

/** What CourseLessons needs. A new `version` loads everything again, for example after a lesson is marked as done. */
type CourseLessonsProps = {
  course: CourseDetail
  version: number
  /** The price of each month. Only for the lecturer of the course. */
  prices?: MonthPrices
  /** Tells the course page that the lecturer changed something. */
  onChange?: () => void
}

/** Module 2: the lessons of a course on one page. Choose a class, then click a month. */
export function CourseLessons({ course, version, prices, onChange }: CourseLessonsProps) {
  const student = useCurrentUser().role === 'student'
  const place = usePlace()
  const classes = useApi(() => packagesApi.packages(course.id), [course.id, version])
  const changed = () => {
    classes.reload()
    onChange?.()
  }
  // "For every student" shows only when there is something in it.
  const hasOpen = course.topics.some((topic) => !topic.packageId)
  return (
    <Loader state={classes}>
      {(list) => {
        // A lecturer without a class can still add lessons for every student.
        const showOpen = hasOpen || (!student && list.length === 0)
        const open =
          (place.classId === 'open' && showOpen) ||
          (!place.classId && student && showOpen && !hasMonths(list))
        // The class in the address, or the first class with an open month, or the first class.
        const item = open
          ? undefined
          : (list.find((c) => c.id === place.classId) ?? list.find((c) => c.openMonthCount > 0) ?? list[0])
        if (!item && !showOpen) return <NoTopics />
        return (
          <div className="stack">
            <ClassCards
              classes={list}
              chosen={item?.id ?? 'open'}
              showOpen={showOpen}
              student={student}
              onChoose={place.chooseClass}
            />
            {item ? (
              <ClassMonths key={item.id} courseId={course.id} classId={item.id} prices={prices} />
            ) : (
              <OpenLessons courseId={course.id} version={version} onChange={changed} />
            )}
          </div>
        )
      }}
    </Loader>
  )
}

/** True when one of the classes has a month. If not, a student starts with the lessons for every student. */
const hasMonths = (classes: CoursePackage[]) => classes.some((item) => item.monthCount > 0)
