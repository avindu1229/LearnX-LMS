import { Tag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import type { LessonsData, Month } from '../api/monthsApi'
import { thisMonth } from '../classes/classLook'
import { type MonthPrices, priceOf } from '../classes/monthPrices'
import { PriceModal } from '../classes/PriceModal'
import { PriceTag } from '../classes/PriceTag'
import { useLessonActions } from './useLessonActions'

/** What MonthTools needs. */
type MonthToolsProps = { data: LessonsData; month: Month; prices: MonthPrices; onRemoved: () => void }

/** For the lecturer, in the banner of the month: see and change the price of the month, or delete a month that is empty. */
export function MonthTools({ data, month, prices, onRemoved }: MonthToolsProps) {
  const [pricing, setPricing] = useState(false)
  const { removeMonth } = useLessonActions(data.course.id, onRemoved)
  const empty = data.topics.length === 0 && data.liveClasses.length === 0
  // The price label says "No price yet" when the price is missing.
  const hasPrice = priceOf(prices, month.period) !== undefined
  // A month that is over cannot be sold any more, so it needs no new price.
  const canPrice = hasPrice || month.period >= thisMonth()
  return (
    <div className="hero-actions month-tools">
      <PriceTag prices={prices} period={month.period} />
      {canPrice ? (
        <Button
          variant={hasPrice ? 'secondary' : 'primary'}
          className="btn-sm"
          onClick={() => setPricing(true)}
        >
          <Tag size={14} /> {hasPrice ? 'Change price' : 'Set the price'}
        </Button>
      ) : null}
      {empty ? (
        <Button
          variant="secondary"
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
