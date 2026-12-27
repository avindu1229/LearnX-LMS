import { History } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { paymentsApi } from '../api/paymentsApi'
import { PaymentCard } from './PaymentCard'
import { PaymentHistory } from './PaymentHistory'

/** One of my payments: what to do now, and what happened until now. */
export function PaymentPage() {
  const id = Number(useParams().paymentId)
  const payment = useApi(() => paymentsApi.myPayment(id), [id])
  const history = useApi(() => paymentsApi.myPaymentHistory(id), [id])
  const bank = useApi(paymentsApi.bank, [])
  const reload = () => {
    payment.reload()
    history.reload()
  }
  return (
    <>
      <PageHeader title="Payment" actions={<Link to="/student/payments">All my payments</Link>} />
      <Loader state={payment}>
        {(p) => (
          <div className="stack">
            <PaymentCard p={p} bank={bank.data} onChange={reload} />
            <Card title="What happened" icon={History}>
              <Loader state={history}>{(steps) => <PaymentHistory history={steps} />}</Loader>
            </Card>
          </div>
        )}
      </Loader>
    </>
  )
}
