import { Landmark } from 'lucide-react'
import { Card } from '../../../components/Card'
import { PageHeader } from '../../../components/PageHeader'
import type { Bank, Payment } from '../api/paymentsApi'
import { HowToPay } from '../payments/HowToPay'

/** The order is made: this is how to pay. */
export function CheckoutDone({ done }: { done: { payment: Payment; bank: Bank } }) {
  return (
    <>
      <PageHeader title="Almost done" subtitle="Your order is saved. Pay and send the slip to finish." />
      <Card title="How to pay" icon={Landmark}>
        <HowToPay payment={done.payment} bank={done.bank} />
      </Card>
    </>
  )
}
