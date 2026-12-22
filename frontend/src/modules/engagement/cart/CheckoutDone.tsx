import { Landmark, Upload } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { PageHeader } from '../../../components/PageHeader'
import type { Bank, Payment } from '../api/paymentsApi'
import { BankBox } from '../payments/BankBox'

/** The order is made: this is how to pay. */
export function CheckoutDone({ done }: { done: { payment: Payment; bank: Bank } }) {
  return (
    <>
      <PageHeader
        title="Almost done"
        subtitle="Your registration is saved. Pay by bank transfer to finish."
      />
      <Card title="Bank transfer details" icon={Landmark}>
        <BankBox bank={done.bank} reference={done.payment.reference} amount={done.payment.amount} />
        <div className="row" style={{ marginTop: '1rem' }}>
          <Link className="btn btn-primary" to="/student/payments">
            <Upload size={16} />
            Upload payment slip
          </Link>
        </div>
      </Card>
    </>
  )
}
