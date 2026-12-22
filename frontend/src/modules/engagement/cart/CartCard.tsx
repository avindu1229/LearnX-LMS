import { CheckCircle2, ShoppingCart } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Alert } from '../../../components/Messages'
import { formatLkr } from '../../../lib/format'
import type { Cart } from '../api/marketplaceApi'
import { CartRow } from './CartRow'

/** What CartCard needs. */
type CartCardProps = {
  cart: Cart
  remove: (id: number) => Promise<void>
  checkout: () => Promise<void>
  busy: boolean
}

/** The courses in the cart, the total and the checkout button. */
export function CartCard({ cart, remove, checkout, busy }: CartCardProps) {
  return (
    <Card title="Your cart" icon={ShoppingCart}>
      {cart.items.some((i) => i.priceChanged) ? (
        <Alert kind="warning">
          A price changed after you added it. Remove that course and add it again to see the new price.
        </Alert>
      ) : null}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Month</th>
              <th>Price</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {cart.items.map((i) => (
              <CartRow key={i.id} item={i} remove={remove} />
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={2}>Total</th>
              <th colSpan={2}>{formatLkr(cart.total)}</th>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="row" style={{ marginTop: '1rem', justifyContent: 'flex-end' }}>
        <Button onClick={checkout} loading={busy} disabled={cart.items.some((i) => i.priceChanged)}>
          <CheckCircle2 size={16} />
          Confirm registration
        </Button>
      </div>
    </Card>
  )
}
