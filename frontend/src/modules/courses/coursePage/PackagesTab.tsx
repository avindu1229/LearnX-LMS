import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import type { CourseDetail } from '../api/coursesApi'
import { type CoursePackage, packagesApi } from '../api/packagesApi'
import { AddPackageCard } from './AddPackageCard'
import { PackageCard } from './PackageCard'

/** The packages of a course, with the topics of each month. The lecturer can add and delete packages. */
export function PackagesTab({ course, manage }: { course: CourseDetail; manage: boolean }) {
  const packages = useApi(() => packagesApi.packages(course.id), [course.id])
  const remove = async (item: CoursePackage) => {
    if (!window.confirm(`Delete the package "${item.name}"?`)) return
    try {
      await packagesApi.remove(item.id)
      packages.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <div className="stack">
      <Alert kind="info">
        A student opens the topics of a month when they have that month. Choose the month of a topic with its
        pencil button under Topics & materials.
      </Alert>
      <Loader state={packages}>
        {(list) => (
          <div className="grid-3">
            {list.map((item) => (
              <PackageCard
                key={item.id}
                item={item}
                topics={course.topics.filter((topic) => topic.packageId === item.id)}
                onRemove={manage && item.topicCount === 0 ? () => remove(item) : undefined}
              />
            ))}
          </div>
        )}
      </Loader>
      {manage ? <AddPackageCard courseId={course.id} onAdded={packages.reload} /> : null}
    </div>
  )
}
