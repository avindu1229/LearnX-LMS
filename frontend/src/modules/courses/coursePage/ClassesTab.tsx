import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import { packagesApi } from '../api/packagesApi'
import { AskForClassCard } from './AskForClassCard'
import { ClassCard } from './ClassCard'

/** The classes of this lecturer, with the topics of each month. A lecturer can ask for one more class. */
export function ClassesTab({ course, manage }: { course: CourseDetail; manage: boolean }) {
  const classes = useApi(() => packagesApi.packages(course.id), [course.id])
  return (
    <div className="stack">
      <Alert kind="info">
        A student opens the topics of a month when they have that month. Choose the class and the month of a
        topic with its pencil button under Topics & materials.
      </Alert>
      <Loader state={classes}>
        {(list) => (
          <div className="grid-3">
            {list.map((item) => (
              <ClassCard
                key={item.id}
                item={item}
                topics={course.topics.filter((topic) => topic.packageId === item.id)}
              />
            ))}
          </div>
        )}
      </Loader>
      {manage ? <AskForClassCard courseId={course.id} /> : null}
    </div>
  )
}
