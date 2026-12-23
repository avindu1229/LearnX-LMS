import { useState } from 'react'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../api/marketplaceApi'
import { AddPriceCard } from './AddPriceCard'
import { PriceTable } from './PriceTable'
import { usePriceActions } from './usePriceActions'

/** For the lecturer: the months and prices of a course. */
export function PricingPanel({ courseId }: { courseId: number }) {
  const state = useApi(() => marketplaceApi.pricing(courseId), [courseId])
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7))
  const [price, setPrice] = useState('2500')
  const [busy, setBusy] = useState(false)

  const { add, update } = usePriceActions(setBusy, state, courseId, period, price)

  return (
    <div className="stack">
      <AddPriceCard
        add={add}
        period={period}
        setPeriod={setPeriod}
        price={price}
        setPrice={setPrice}
        busy={busy}
      />
      <PriceTable state={state} update={update} />
    </div>
  )
}
