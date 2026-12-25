import { useParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { MonthContent } from './MonthContent'

/** Module 2: the page of one month. The address says which class and which month, like 2026-12. */
export function MonthPage() {
  const { classId, period = '' } = useParams()
  const state = useApi(() => monthsApi.lessons(Number(classId), period), [classId, period])
  return (
    <Loader state={state}>
      {(data) => <MonthContent data={data} period={period} onChange={state.reload} />}
    </Loader>
  )
}
