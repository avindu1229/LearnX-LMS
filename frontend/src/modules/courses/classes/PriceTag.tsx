import { formatLkr } from '../../../lib/format'
import { thisMonth } from './classLook'
import { type MonthPrices, priceOf } from './monthPrices'

/** The price of a month as a small label. The colour says if students can buy it. */
export function PriceTag({ prices, period }: { prices: MonthPrices; period: string }) {
  const price = priceOf(prices, period)
  const over = period < thisMonth()
  if (!price && over) return <span className="price-tag">Month is over</span>
  if (!price) return <span className="price-tag missing">No price yet</span>
  const onSale = price.isActive && prices.published && !over
  const state = onSale ? 'On sale' : over ? 'Month is over' : price.isActive ? '' : 'Not on sale'
  return (
    <span className={`price-tag ${onSale ? 'on' : ''}`}>
      <strong>{formatLkr(price.price)}</strong> {state}
    </span>
  )
}
