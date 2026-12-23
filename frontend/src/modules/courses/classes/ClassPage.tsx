import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { type ClassPageData, monthsApi } from '../api/monthsApi'
import { ClassHero } from './ClassHero'
import { nextFreeMonth, thisMonth } from './classLook'
import { MonthGrid } from './MonthGrid'
import { MonthModal } from './MonthModal'
import { YearBar } from './YearBar'

/** Module 2: one class, for example the theory class. Its months are cards. */
export function ClassPage() {
  const id = Number(useParams().classId)
  const state = useApi(() => monthsApi.classPage(id), [id])
  return <Loader state={state}>{(data) => <ClassMonths data={data} onChange={state.reload} />}</Loader>
}

/** The banner, the year, and the cards of that year. */
function ClassMonths({ data, onChange }: { data: ClassPageData; onChange: () => void }) {
  const { class: item, course, months, isOwner } = data
  const student = useCurrentUser().role === 'student'
  // Start with the year of the newest month that is not in the future, or this year.
  const newest = months.find((month) => month.period <= thisMonth()) ?? months.at(-1)
  const [year, setYear] = useState(Number((newest?.period ?? thisMonth()).slice(0, 4)))
  // The month in the open window, or null when the window is closed.
  const [adding, setAdding] = useState<string | null>(null)
  const ofYear = months.filter((month) => month.period.startsWith(String(year)))
  // A student who only looks around goes back to the list of classes.
  const joined = !student || item.openMonthCount > 0
  const back = joined
    ? { to: `/courses/${course.id}`, label: course.title }
    : { to: `/buy-classes/${course.subject.id}`, label: `${course.subject.name} classes` }
  return (
    <div className="stack">
      <ClassHero
        course={course}
        kind={item.kind}
        back={back}
        title={item.name}
        text={`${course.title} · ${course.lecturer.fullName}`}
        actions={
          isOwner ? (
            <Button variant="secondary" onClick={() => setAdding(nextFreeMonth(months, year))}>
              <Plus size={16} /> Add month
            </Button>
          ) : null
        }
      />
      <YearBar months={months} year={year} setYear={setYear} onAdd={isOwner ? setAdding : undefined} />
      <MonthGrid
        months={[...ofYear].reverse()}
        year={year}
        kind={item.kind}
        student={student}
        onAdd={isOwner ? () => setAdding(nextFreeMonth(months, year)) : undefined}
      />
      {adding ? (
        <MonthModal
          classId={item.id}
          period={adding}
          onClose={() => setAdding(null)}
          onSaved={() => {
            setAdding(null)
            onChange()
          }}
        />
      ) : null}
    </div>
  )
}
