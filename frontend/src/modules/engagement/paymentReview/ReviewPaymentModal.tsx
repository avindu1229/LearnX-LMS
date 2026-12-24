import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { PaymentOverview } from '../api/paymentsApi'
import { PaymentReview } from './PaymentReview'

/** The window to check one payment. */
export function ReviewPaymentModal({
  openId,
  setOpenId,
  state,
}: {
  openId: number
  setOpenId: Dispatch<SetStateAction<number>>
  state: ApiState<PaymentOverview>
}) {
  return (
    <Modal open={openId > 0} wide title="Review payment" onClose={() => setOpenId(0)}>
      {openId > 0 ? (
        <PaymentReview
          id={openId}
          onDone={() => {
            setOpenId(0)
            state.reload()
          }}
        />
      ) : null}
    </Modal>
  )
}
