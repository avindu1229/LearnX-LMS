import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { monthsApi } from '../api/monthsApi'
import { nextFreeMonth } from './classLook'
import { MonthList } from './MonthList'
import { MonthModal } from './MonthModal'
import type { MonthPrices } from './monthPrices'
import { PricedMonths } from './PricedMonths'
import { usePlace } from './usePlace'

/** What ClassMonths needs. Only the lecturer gets `prices`. `onChange` tells the page that a number changed. */
type ClassMonthsProps = {
  courseId: number
  classId: number
  version: number
  prices?: MonthPrices
  onChange: () => void
}

/** The months of the chosen class. Each month is a card, and its lessons are inside. */
export function ClassMonths({ courseId, classId, version, prices, onChange }: ClassMonthsProps) {
  const place = usePlace()
  const state = useApi(() => monthsApi.classPage(classId), [classId, version])
  // The month in the "Add a month" window. null means the window is closed.
  const [adding, setAdding] = useState<string | null>(null)
  const choose = (period: string) => place.chooseMonth(classId, period)
  const changed = () => {
    state.reload()
    onChange()
  }
  return (
    <Loader state={state}>
      {({ months }) => (
        <section className="month-cards">
          <div className="row-between">
            <h2>Months</h2>
            {prices ? (
              <Button onClick={() => setAdding(nextFreeMonth(months))}>
                <Plus size={16} /> Add month
              </Button>
            ) : null}
          </div>
          {months.length === 0 ? (
            <p className="month-empty">
              {prices
                ? 'No months yet. Click "Add month". You choose the month, its price and the first topic.'
                : 'This class has no months yet.'}
            </p>
          ) : (
            <MonthList
              classId={classId}
              months={months}
              chosen={place.month}
              version={version}
              prices={prices}
              onChoose={choose}
              onChange={changed}
            />
          )}
          {prices ? <PricedMonths months={months} prices={prices} onAdd={setAdding} /> : null}
          {prices && adding ? (
            <MonthModal
              courseId={courseId}
              classId={classId}
              months={months}
              prices={prices}
              start={adding}
              onClose={() => setAdding(null)}
              onSaved={(period) => {
                setAdding(null)
                changed()
                choose(period)
              }}
            />
          ) : null}
        </section>
      )}
    </Loader>
  )
}
