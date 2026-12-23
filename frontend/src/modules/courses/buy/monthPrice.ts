import type { CatalogCourse } from '../../engagement/api/marketplaceApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'

/** The price of a course for one month. */
export type MonthPrice = CatalogCourse['periods'][number]

/** What a student can do with a locked month. */
export type BuyState = { can: 'buy'; price: MonthPrice } | { can: 'cart' | 'wait' | 'ask' | 'nothing' }

/**
 * Module 5 owns the prices and the cart. Today it sells one month of the whole course, only to a new student,
 * and never a past month. This function says what is possible, so no button sells the wrong thing.
 */
export function buyState(shop: CatalogCourse, period: string): BuyState {
  if (shop.myStatus === 'IN_CART') return { can: 'cart' }
  if (shop.myStatus === 'PENDING') return { can: 'wait' }
  if (shop.myStatus === 'ACTIVE') return { can: 'ask' }
  const price = shop.periods.find((p) => p.period === period)
  return price ? { can: 'buy', price } : { can: 'nothing' }
}

/** Reads the prices of some courses. A course without an answer has no price. */
export async function loadPrices(courseIds: number[]) {
  const answers = await Promise.all(
    courseIds.map((id) =>
      marketplaceApi.catalogCourse(id).then(
        (a) => a.course,
        () => null,
      ),
    ),
  )
  return answers.filter((course) => course !== null)
}
