import { Lock, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { formatLkr, formatMonth } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../../engagement/api/marketplaceApi'
import type { CourseSummary } from '../api/coursesApi'
import { buyState } from './monthPrice'

/** Shown on a locked month: the price and the button for the cart, or why the month cannot be bought now. */
export function BuyMonthBox({ course, period }: { course: CourseSummary; period: string }) {
  const shop = useApi(() => marketplaceApi.catalogCourse(course.id), [course.id])
  const [busy, setBusy] = useState(false)
  const state = shop.data ? buyState(shop.data.course, period) : null
  const add = async (pricingId: number) => {
    setBusy(true)
    try {
      await marketplaceApi.addToCart(pricingId)
      notify.success('Added to your cart.')
      shop.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const texts = {
    buy: `The price is for all classes of ${course.lecturer.fullName} in ${course.title}.`,
    cart: 'This course is in your cart. Pay there to open it.',
    wait: 'We are checking your payment. The course opens when an admin approves it.',
    ask: 'You are already in this course. Ask the LearnX office to open this month for you.',
    nothing: 'This month is not on sale. Ask the LearnX office if you need it.',
  }
  return (
    <section className="buy-box">
      <span className="buy-box-icon">
        <Lock size={20} />
      </span>
      <div>
        <strong>{formatMonth(period)} is locked</strong>
        <p>{shop.error ?? (state ? texts[state.can] : 'Looking for the price…')}</p>
      </div>
      {state?.can === 'buy' ? (
        <>
          <strong className="buy-box-price">{formatLkr(state.price.price)}</strong>
          <Button loading={busy} onClick={() => add(state.price.pricingId)}>
            <ShoppingCart size={16} /> Add to cart
          </Button>
        </>
      ) : null}
      {state?.can === 'cart' ? (
        <Link className="btn btn-primary" to="/student/cart">
          <ShoppingCart size={16} /> Open my cart
        </Link>
      ) : null}
      {state?.can === 'wait' ? (
        <Link className="btn btn-secondary" to="/student/payments">
          My payments
        </Link>
      ) : null}
    </section>
  )
}
