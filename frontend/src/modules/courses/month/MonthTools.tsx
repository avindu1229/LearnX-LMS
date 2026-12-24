import { Tag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import type { LessonsData, Month } from '../api/monthsApi'
import { type MonthPrices, priceOf } from '../classes/monthPrices'
import { PriceModal } from '../classes/PriceModal'
import { useLessonActions } from './useLessonActions'

/** What MonthTools needs. */
type MonthToolsProps = { data: LessonsData; month: Month; prices: MonthPrices; onRemoved: () => void }

/** For the lecturer: change the price of the month, or delete a month that is empty. */
export function MonthTools({ data, month, prices, onRemoved }: MonthToolsProps) {
  const [pricing, setPricing] = useState(false)
  const { removeMonth } = useLessonActions(data.course.id, onRemoved)
  const empty = data.topics.length === 0 && data.liveClasses.length === 0
  const hasPrice = priceOf(prices, month.period) !== undefined
  return (
    <div className="month-tools">
      <Button variant={hasPrice ? 'ghost' : 'primary'} className="btn-sm" onClick={() => setPricing(true)}>
        <Tag size={14} /> {hasPrice ? 'Change price' : 'Set the price'}
      </Button>
      {empty ? (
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
      {pricing ? (
        <PriceModal
          courseId={data.course.id}
          period={month.period}
          prices={prices}
          onClose={() => setPricing(false)}
        />
      ) : null}
    </div>
  )
}
