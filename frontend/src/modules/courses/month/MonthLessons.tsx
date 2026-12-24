import { useCurrentUser } from '../../../app/AuthContext'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import type { MonthPrices } from '../classes/monthPrices'
import { LessonsView } from './LessonsView'
import { LockedMonth } from './LockedMonth'
import { MonthTools } from './MonthTools'

/** What MonthLessons needs. `onChange` tells the month cards that a number changed. */
type MonthLessonsProps = {
  classId: number
  period: string
  version: number
  prices?: MonthPrices
  onChange: () => void
}

/** Everything inside an open month card: the topics and the lessons. */
export function MonthLessons({ classId, period, version, prices, onChange }: MonthLessonsProps) {
  const state = useApi(() => monthsApi.lessons(classId, period), [classId, period, version])
  const student = useCurrentUser().role === 'student'
  const changed = () => {
    state.reload()
    onChange()
  }
  return (
    <Loader state={state}>
      {(data) => (
        <>
          {prices && data.month ? (
            <MonthTools data={data} month={data.month} prices={prices} onRemoved={onChange} />
          ) : null}
          {student && !data.isOpen ? <LockedMonth period={period} /> : null}
          <LessonsView data={data} onChange={changed} />
        </>
      )}
    </Loader>
  )
}
