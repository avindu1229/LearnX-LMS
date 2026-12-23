import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { LessonsView } from './LessonsView'

/** What OpenLessons needs. `onChange` tells the course page that something changed. */
type OpenLessonsProps = { courseId: number; version: number; onChange: () => void }

/** The lessons without a month. Every student of the course can open them. */
export function OpenLessons({ courseId, version, onChange }: OpenLessonsProps) {
  const state = useApi(() => monthsApi.openLessons(courseId), [courseId, version])
  const changed = () => {
    state.reload()
    onChange()
  }
  return (
    <Loader state={state}>
      {(data) => (
        <section className="card month-lessons">
          <header className="month-top">
            <div>
              <h2>For every student</h2>
              <p className="muted">These lessons need no month. Every student of the course can open them.</p>
            </div>
          </header>
          <LessonsView data={data} onChange={changed} />
        </section>
      )}
    </Loader>
  )
}
