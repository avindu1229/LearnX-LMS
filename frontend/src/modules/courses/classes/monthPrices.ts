import { marketplaceApi, type PricingRow } from '../../engagement/api/marketplaceApi'

/** The prices of a course, one for each month. `published` is false while students cannot see the course. */
export type MonthPrices = { rows: PricingRow[]; published: boolean; reload: () => void }

/** The price of one month, or nothing when the lecturer has not set it. */
export const priceOf = (prices: MonthPrices, period: string) =>
  prices.rows.find((row) => row.period === period)

/** Saves the price of a month: changes it when there is one, or adds it. */
export async function savePrice(
  courseId: number,
  prices: MonthPrices,
  period: string,
  price: number,
  onSale = true,
) {
  const old = priceOf(prices, period)
  if (old) await marketplaceApi.updatePricing(old.id, price, onSale)
  else await marketplaceApi.addPricing(courseId, period, price)
  prices.reload()
}
