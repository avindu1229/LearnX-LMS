import { Receipt } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { paymentsApi } from '../api/paymentsApi'
import { PaymentCard } from './PaymentCard'

/** All my payments. */
export function PaymentsPage() {
  const state = useApi(paymentsApi.myPayments, [])
  const bank = useApi(paymentsApi.bank, [])
  return (
    <>
      <PageHeader
        title="My payments"
        subtitle="Send your slips, see what is approved, and why a slip was rejected."
      />
      <Loader state={state}>
        {(rows) =>
          rows.length === 0 ? (
            <Card>
              <EmptyState title="No payments yet" icon={Receipt}>
                <Link to="/student/register-courses">Find a course</Link>
              </EmptyState>
            </Card>
          ) : (
            <div className="stack">
              {rows.map((p) => (
                <PaymentCard key={p.id} p={p} bank={bank.data} onChange={state.reload} />
              ))}
            </div>
          )
        }
      </Loader>
    </>
  )
}
