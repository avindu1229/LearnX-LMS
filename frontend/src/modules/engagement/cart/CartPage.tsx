import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../api/marketplaceApi'
import type { Bank, Payment } from '../api/paymentsApi'
import { CartCard } from './CartCard'
import { CheckoutDone } from './CheckoutDone'
import { useCartActions } from './useCartActions'

/** My cart and the checkout. */
export function CartPage() {
  const state = useApi(marketplaceApi.cart, [])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ payment: Payment; bank: Bank } | null>(null)

  const { remove, checkout } = useCartActions(state, setBusy, setDone)

  if (done) return <CheckoutDone done={done} />

  return (
    <>
      <PageHeader
        title="Cart & checkout"
        subtitle="Check your courses, then confirm to get your bank transfer reference."
      />
      <Loader state={state}>
        {(cart) =>
          cart.items.length === 0 ? (
            <Card>
              <EmptyState title="Your cart is empty" icon={ShoppingCart}>
                <Link to="/student/register-courses">Browse courses</Link>
              </EmptyState>
            </Card>
          ) : (
            <CartCard cart={cart} remove={remove} checkout={checkout} busy={busy} />
          )
        }
      </Loader>
    </>
  )
}
