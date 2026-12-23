import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { formatMonth } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import type { CoursePackage } from '../api/packagesApi'
import { type LessonsData, type Month, monthsApi } from '../api/monthsApi'
import { BuyMonthBox } from '../buy/BuyMonthBox'
import { ClassHero } from '../classes/ClassHero'
import { MonthModal } from '../classes/MonthModal'
import { LessonsView } from './LessonsView'
import { useLessonActions } from './useLessonActions'

/** Module 2: one month of a class, with its tutes, papers, recordings and live classes. */
export function MonthPage() {
  const { classId, period = '' } = useParams()
  const id = Number(classId)
  const state = useApi(() => monthsApi.lessons(id, period), [id, period])
  return (
    <Loader state={state}>
      {(data) =>
        data.class && data.month ? (
          <MonthLessons data={data} item={data.class} month={data.month} onChange={state.reload} />
        ) : null
      }
    </Loader>
  )
}

/** What MonthLessons needs. */
type MonthLessonsProps = { data: LessonsData; item: CoursePackage; month: Month; onChange: () => void }

/** The banner of the month, the box to buy a locked month, and the lessons. */
function MonthLessons({ data, item, month, onChange }: MonthLessonsProps) {
  const navigate = useNavigate()
  const student = useCurrentUser().role === 'student'
  const [renaming, setRenaming] = useState(false)
  const { removeMonth } = useLessonActions(data.course.id, onChange)
  const classPage = `/classes/${item.id}`
  const empty = data.topics.length === 0 && data.liveClasses.length === 0
  return (
    <div className="stack">
      <ClassHero
        course={data.course}
        kind={item.kind}
        back={{ to: classPage, label: `${item.name}, all months` }}
        title={formatMonth(month.period)}
        text={[month.title, item.name, data.course.title, data.course.lecturer.fullName]
          .filter(Boolean)
          .join(' · ')}
        actions={
          data.isOwner ? (
            <>
              <Button variant="secondary" onClick={() => setRenaming(true)}>
                <Pencil size={15} /> {month.title ? 'Change title' : 'Add a title'}
              </Button>
              {empty ? (
                <Button
                  variant="secondary"
                  onClick={async () => {
                    if (await removeMonth(month.id)) navigate(classPage)
                  }}
                >
                  <Trash2 size={15} /> Delete month
                </Button>
              ) : null}
            </>
          ) : null
        }
      />
      {student && !data.isOpen ? <BuyMonthBox course={data.course} period={month.period} /> : null}
      <LessonsView data={data} onChange={onChange} />
      {renaming ? (
        <MonthModal
          classId={item.id}
          period={month.period}
          month={month}
          onClose={() => setRenaming(false)}
          onSaved={() => {
            setRenaming(false)
            onChange()
          }}
        />
      ) : null}
    </div>
  )
}
