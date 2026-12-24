import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { marketplaceApi, type MonthOnSale } from '../api/marketplaceApi'
import type { Payment } from '../api/paymentsApi'

/** The two ways to buy a month: enrol at once, or put it in the cart with other months. */
export function useBuyMonth(month: MonthOnSale, onOrder: (order: Payment) => void, onChange: () => void) {
  const [busy, setBusy] = useState(false)

  /** Runs one call. A problem is shown to the student. */
  const run = async (call: () => Promise<void>) => {
    setBusy(true)
    try {
      await call()
    } catch (e) {
      notify.error(errorMessage(e))
      onChange()
    } finally {
      setBusy(false)
    }
  }

  const enrol = () => run(async () => onOrder(await marketplaceApi.enrolNow(month.pricingId)))

  const addToCart = () =>
    run(async () => {
      await marketplaceApi.addToCart(month.pricingId)
      notify.success(`${month.label} added to your cart`)
      onChange()
    })

  return { busy, enrol, addToCart }
}
