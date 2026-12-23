import { useState } from 'react'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { MonthLessons } from '../month/MonthLessons'
import { nextFreeMonth, startMonth } from './classLook'
import { MonthCards } from './MonthCards'
import { MonthModal } from './MonthModal'
import { usePlace } from './usePlace'

/** What ClassMonths needs. `onChange` tells the class cards that a number changed. */
type ClassMonthsProps = { classId: number; version: number; onChange: () => void }

/** The months of the chosen class, and the lessons of the chosen month. */
export function ClassMonths({ classId, version, onChange }: ClassMonthsProps) {
  const place = usePlace()
  const state = useApi(() => monthsApi.classPage(classId), [classId, version])
  const [adding, setAdding] = useState(false)
  const changed = () => {
    state.reload()
    onChange()
  }
  return (
    <Loader state={state}>
      {({ months, isOwner }) => {
        const chosen = months.find((month) => month.period === place.month) ?? startMonth(months)
        return (
          <>
            <MonthCards
              months={months}
              chosen={chosen}
              onChoose={(period) => place.chooseMonth(classId, period)}
              onAdd={isOwner ? () => setAdding(true) : undefined}
            />
            {chosen ? (
              <MonthLessons
                key={chosen.id}
                classId={classId}
                period={chosen.period}
                version={version}
                onChange={changed}
              />
            ) : null}
            {adding ? (
              <MonthModal
                classId={classId}
                period={nextFreeMonth(months)}
                onClose={() => setAdding(false)}
                onSaved={(period) => {
                  setAdding(false)
                  changed()
                  place.chooseMonth(classId, period)
                }}
              />
            ) : null}
          </>
        )
      }}
    </Loader>
  )
}
