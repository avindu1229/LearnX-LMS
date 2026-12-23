import { CircleAlert, Store } from 'lucide-react'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'
import type { CourseSummary } from '../api/coursesApi'
import { saleSteps } from './saleRules'

/** One line on the lecturer's course card: can students buy this course, and if not, what is missing? */
export function SaleStatus({ course }: { course: CourseSummary }) {
  const prices = useApi(() => marketplaceApi.pricing(course.id), [course.id])
  if (!prices.data || course.hiddenReason) return null
  const { hasTopic, hasPrice, published, onSale } = saleSteps(course, prices.data)
  if (onSale)
    return (
      <p className="sale-status on">
        <Store size={16} /> In the Course marketplace
      </p>
    )
  const missing = [
    hasTopic ? '' : 'add a month',
    hasPrice ? '' : 'set a price',
    published ? '' : 'publish it',
  ]
  return (
    <p className="sale-status">
      <CircleAlert size={16} /> Students cannot buy it yet: {missing.filter(Boolean).join(', ')}
    </p>
  )
}
