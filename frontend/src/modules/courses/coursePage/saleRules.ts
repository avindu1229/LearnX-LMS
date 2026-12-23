import type { PricingRow } from '../../engagement/api/marketplaceApi'
import type { CourseSummary } from '../api/coursesApi'
import { thisMonth } from '../classes/classLook'

/** The three things a course needs before it shows in the Course marketplace. */
export function saleSteps(course: CourseSummary, prices: PricingRow[]) {
  const hasTopic = course.topicCount > 0
  const hasPrice = prices.some((price) => price.isActive && price.period >= thisMonth())
  const published = course.status === 'PUBLISHED'
  return { hasTopic, hasPrice, published, onSale: hasTopic && hasPrice && published }
}
