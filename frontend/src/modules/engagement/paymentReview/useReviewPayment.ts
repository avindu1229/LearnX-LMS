import type { Dispatch, SetStateAction } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Reviewer, reviewApi } from '../api/reviewApi'

/** Sends the decision to the server. */
export function useReviewPayment(
  setBusy: Dispatch<SetStateAction<'' | 'approve' | 'reject'>>,
  who: Reviewer,
  id: number,
  reason: string,
  onDone: () => void,
) {
  const act = async (kind: 'approve' | 'reject') => {
    setBusy(kind)
    try {
      if (kind === 'approve') await reviewApi.approve(who, id)
      else await reviewApi.reject(who, id, reason.trim())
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
