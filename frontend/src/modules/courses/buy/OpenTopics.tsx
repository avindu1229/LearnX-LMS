import { plural } from '../../../lib/format'
import type { ClassWithCourse } from '../api/monthsApi'

/** Some topics are in no month. Every student of the course gets them, so the card says how many there are. */
export function OpenTopics({ item, list }: { item: ClassWithCourse; list: ClassWithCourse[] }) {
  const inClasses = list
    .filter((other) => other.course.id === item.course.id)
    .reduce((sum, other) => sum + other.class.topicCount, 0)
  const open = item.course.topicCount - inClasses
  if (open <= 0) return null
  return <span className="muted small">Plus {plural(open, 'topic')} for every student of this course</span>
}
