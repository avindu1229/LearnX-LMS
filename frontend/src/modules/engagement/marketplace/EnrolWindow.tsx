import { Loader } from '../../../components/Loader'
import { Modal } from '../../../components/Modal'
import { useApi } from '../../../lib/useApi'
import { type Payment, paymentsApi } from '../api/paymentsApi'
import { HowToPay } from '../payments/HowToPay'

/** Opens after "Enrol now" and shows how to pay. */
export function EnrolWindow({ order, onClose }: { order: Payment | null; onClose: () => void }) {
  return (
    <Modal open={order !== null} wide title="Pay to open your month" onClose={onClose}>
      {order ? <EnrolSteps order={order} /> : null}
    </Modal>
  )
}

/** Loads the bank account and the WhatsApp number, then shows the steps. */
function EnrolSteps({ order }: { order: Payment }) {
  const bank = useApi(paymentsApi.bank, [])
  return <Loader state={bank}>{(b) => <HowToPay payment={order} bank={b} />}</Loader>
}
