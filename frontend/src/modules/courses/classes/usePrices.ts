import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'
import type { CourseSummary } from '../api/coursesApi'
import type { MonthPrices } from './monthPrices'

/** Loads the price of each month. Only the lecturer of the course gets prices, for others it is undefined. */
export function usePrices(course: CourseSummary, isOwner: boolean): MonthPrices | undefined {
  const prices = useApi(
    () => (isOwner ? marketplaceApi.pricing(course.id) : Promise.resolve([])),
    [course.id, isOwner],
  )
  if (!isOwner || !prices.data) return undefined
  return { rows: prices.data, published: course.status === 'PUBLISHED', reload: prices.reload }
}
