import type { Dispatch, SetStateAction } from 'react'
import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import { marketplaceApi, type PricingRow } from '../api/marketplaceApi'

/** Adds and changes prices. */
export function usePriceActions(
  setBusy: Dispatch<SetStateAction<boolean>>,
  state: ApiState<PricingRow[]>,
  courseId: number,
  period: string,
  price: string,
) {
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      state.setData(await marketplaceApi.addPricing(courseId, period, Number(price)))
      notify.success('Price added')
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const update = async (id: number, p: number, active: boolean) => {
    try {
      state.setData(await marketplaceApi.updatePricing(id, p, active))
      notify.success('Price updated')
    } catch (err) {
      notify.error(errorMessage(err))
    }
  }
  return { add, update }
}
