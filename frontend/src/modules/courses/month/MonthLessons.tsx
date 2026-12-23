import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { formatMonth } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { type LessonsData, type Month, monthsApi } from '../api/monthsApi'
import { MonthModal } from '../classes/MonthModal'
import { LessonsView } from './LessonsView'
import { LockedMonth } from './LockedMonth'
import { useLessonActions } from './useLessonActions'

/** What MonthLessons needs. `onChange` tells the month cards that a number changed. */
type MonthLessonsProps = { classId: number; period: string; version: number; onChange: () => void }

/** Step 3: the lessons of the chosen month. */
export function MonthLessons({ classId, period, version, onChange }: MonthLessonsProps) {
  const state = useApi(() => monthsApi.lessons(classId, period), [classId, period, version])
  const student = useCurrentUser().role === 'student'
  const changed = () => {
    state.reload()
    onChange()
  }
  return (
    <Loader state={state}>
      {(data) => (
        <section className="card month-lessons">
          {data.month ? (
            <MonthTop data={data} month={data.month} onChange={changed} onRemoved={onChange} />
          ) : null}
          {student && !data.isOpen ? <LockedMonth period={period} /> : null}
          <LessonsView data={data} onChange={changed} />
        </section>
      )}
    </Loader>
  )
}

/** What MonthTop needs. */
type MonthTopProps = { data: LessonsData; month: Month; onChange: () => void; onRemoved: () => void }

/** The name of the month. The lecturer can change its title, and delete a month without lessons. */
function MonthTop({ data, month, onChange, onRemoved }: MonthTopProps) {
  const [renaming, setRenaming] = useState(false)
  const { removeMonth } = useLessonActions(data.course.id, onChange)
  const empty = data.topics.length === 0 && data.liveClasses.length === 0
  return (
    <header className="month-top">
      <div>
        <h2>{formatMonth(month.period)}</h2>
        {month.title ? <p className="muted">{month.title}</p> : null}
      </div>
      {data.isOwner ? (
        <Button variant="ghost" className="btn-sm" onClick={() => setRenaming(true)}>
          <Pencil size={14} /> {month.title ? 'Change title' : 'Add a title'}
        </Button>
      ) : null}
      {data.isOwner && empty ? (
        <Button
          variant="ghost"
          className="btn-sm"
          onClick={async () => {
            if (await removeMonth(month.id)) onRemoved()
          }}
        >
          <Trash2 size={14} /> Delete month
        </Button>
      ) : null}
      {renaming ? (
        <MonthModal
          classId={month.packageId}
          period={month.period}
          month={month}
          onClose={() => setRenaming(false)}
          onSaved={() => {
            setRenaming(false)
            onChange()
          }}
        />
      ) : null}
    </header>
  )
}
