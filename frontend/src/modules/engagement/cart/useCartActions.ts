import type { Dispatch, SetStateAction } from 'react'
import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import { type Cart, marketplaceApi } from '../api/marketplaceApi'
import type { Bank, Payment } from '../api/paymentsApi'

/** Removes a course, or checks out. */
export function useCartActions(
  state: ApiState<Cart>,
  setBusy: Dispatch<SetStateAction<boolean>>,
  setDone: Dispatch<SetStateAction<{ payment: Payment; bank: Bank } | null>>,
) {
  const remove = async (id: number) => {
    try {
      state.setData(await marketplaceApi.removeFromCart(id))
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const checkout = async () => {
    setBusy(true)
    try {
      const r = await marketplaceApi.checkout()
      setDone(r)
      notify.success('Registration created')
      state.reload()
    } catch (e) {
      notify.error(errorMessage(e))
      state.reload()
    } finally {
      setBusy(false)
    }
  }
  return { remove, checkout }
}
