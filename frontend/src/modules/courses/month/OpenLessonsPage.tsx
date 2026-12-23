import { useParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { ClassHero } from '../classes/ClassHero'
import { LessonsView } from './LessonsView'

/** Module 2: the lessons without a month. Every student of the course can open them. */
export function OpenLessonsPage() {
  const id = Number(useParams().courseId)
  const state = useApi(() => monthsApi.openLessons(id), [id])
  return (
    <Loader state={state}>
      {(data) => (
        <div className="stack">
          <ClassHero
            course={data.course}
            kind="MAIN"
            back={{ to: `/courses/${id}`, label: data.course.title }}
            title="For every student"
            text="These lessons need no month. Every student of the course can open them."
          />
          <LessonsView data={data} onChange={state.reload} />
        </div>
      )}
    </Loader>
  )
}
