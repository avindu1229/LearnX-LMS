import { Receipt } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { plural } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { reviewApi } from '../api/reviewApi'

/** Dashboard card: payments that wait for this lecturer. Shows nothing when only admins check payments. */
export function LecturerPaymentsWidget() {
  const { data } = useApi(reviewApi.lecturerEnabled, [])
  return data?.enabled ? <WaitingPayments /> : null
}

/** How many payments wait. */
function WaitingPayments() {
  const state = useApi(() => reviewApi.lecturerPayments({ status: 'PENDING' }), [])
  return (
    <Card title="Payments to check" icon={Receipt} actions={<Link to="/lecturer/payments">Open</Link>}>
      <Loader state={state}>
        {({ counts }) => (
          <p>
            {counts.pending ? `${plural(counts.pending, 'payment')} waiting for you.` : 'Nothing is waiting.'}
          </p>
        )}
      </Loader>
    </Card>
  )
}
