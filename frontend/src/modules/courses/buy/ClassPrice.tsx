import { formatLkr } from '../../../lib/format'
import type { CatalogCourse } from '../../engagement/api/marketplaceApi'

/** The words for a student who already did something with this course. */
const statusText = {
  IN_CART: 'In your cart',
  PENDING: 'Payment is being checked',
  ACTIVE: 'You are in this course',
}

/** The price line on a class card. The price is for one month and for all classes of this lecturer. */
export function ClassPrice({ shop }: { shop?: CatalogCourse }) {
  if (shop && shop.myStatus !== 'NONE')
    return <span className="class-price joined">{statusText[shop.myStatus]}</span>
  const next = shop?.periods[0]
  if (!next) return <span className="class-price muted small">Not on sale now</span>
  return (
    <span className="class-price">
      <strong>{formatLkr(next.price)}</strong>
      <small>{next.label}, all classes of this lecturer</small>
    </span>
  )
}
