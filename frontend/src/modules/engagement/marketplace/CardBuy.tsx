import { ArrowRight, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { formatLkr } from '../../../lib/format'
import type { MonthOnSale } from '../api/marketplaceApi'
import type { Payment } from '../api/paymentsApi'
import { useBuyMonth } from './useBuyMonth'

/** What CardBuy needs. */
type CardBuyProps = {
  courseId: number
  month: MonthOnSale
  onOrder: (order: Payment) => void
  onChange: () => void
}

/** The bottom of a course card: the price, and the button that fits the chosen month. */
export function CardBuy({ courseId, month, onOrder, onChange }: CardBuyProps) {
  const { busy, enrol, addToCart } = useBuyMonth(month, onOrder, onChange)
  return (
    <div className="market-buy">
      <span className="market-price">
        <small>{month.label}</small>
        <strong>{formatLkr(month.price)}</strong>
      </span>
      {month.state === 'OPEN' ? (
        <Link className="btn btn-secondary" to={`/courses/${courseId}`}>
          Open course
          <ArrowRight size={16} />
        </Link>
      ) : month.state === 'PENDING' ? (
        <Link className="btn btn-secondary" to="/student/payments">
          See my payment
          <ArrowRight size={16} />
        </Link>
      ) : (
        <span className="market-buttons">
          {month.state === 'IN_CART' ? (
            <Link className="btn btn-secondary" to="/student/cart">
              In my cart
            </Link>
          ) : (
            <Button
              variant="secondary"
              onClick={addToCart}
              disabled={busy}
              aria-label="Add to cart"
              title="Add to cart"
            >
              <ShoppingCart size={17} />
            </Button>
          )}
          <Button onClick={enrol} loading={busy}>
            Enrol now
          </Button>
        </span>
      )}
    </div>
  )
}
