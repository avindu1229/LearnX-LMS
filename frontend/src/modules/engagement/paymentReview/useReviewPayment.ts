import type { Dispatch, SetStateAction } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { paymentsApi } from '../api/paymentsApi'

/** Sends the admin's decision to the server. */
export function useReviewPayment(
  setBusy: Dispatch<SetStateAction<'' | 'approve' | 'reject'>>,
  id: number,
  reason: string,
  onDone: () => void,
) {
  const act = async (kind: 'approve' | 'reject') => {
    setBusy(kind)
    try {
      if (kind === 'approve') await paymentsApi.approve(id)
      else await paymentsApi.reject(id, reason.trim())
      notify.success(
        kind === 'approve'
          ? 'Activated. The student can open the paid month now.'
          : 'Rejected. The student was told why.',
      )
      onDone()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy('')
    }
  }
  return { act }
}
