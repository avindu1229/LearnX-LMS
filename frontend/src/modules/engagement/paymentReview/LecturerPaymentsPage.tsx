import { CheckCircle2, Receipt } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { reviewApi } from '../api/reviewApi'
import { PaymentTable } from './PaymentTable'

/** For the lecturer: payments for my own courses. An admin can switch this off for all lecturers. */
export function LecturerPaymentsPage() {
  const enabled = useApi(reviewApi.lecturerEnabled, [])
  return (
    <>
      <PageHeader title="Payments for my courses" subtitle="Check each slip, then open the month." />
      <Loader state={enabled}>
        {(e) =>
          e.enabled ? (
            <PaymentsOfMyCourses />
          ) : (
            <Card>
              <EmptyState title="Only admins check payments" icon={Receipt}>
                This is switched off for lecturers.
              </EmptyState>
            </Card>
          )
        }
      </Loader>
    </>
  )
}

/** The list with its status filter. */
function PaymentsOfMyCourses() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('PENDING')
  const [page, setPage] = useState(1)
  const state = useApi(
    () => reviewApi.lecturerPayments({ status: status || undefined, page }),
    [status, page],
  )
  return (
    <Card>
      <div className="toolbar">
        <SelectField
          label="Status"
          value={status}
          onChange={(e) => {
            setPage(1)
            setStatus(e.target.value)
          }}
        >
          <option value="">All</option>
          <option value="PENDING">Waiting for review</option>
          <option value="AWAITING_SLIP">No slip yet</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </SelectField>
      </div>
      <Loader state={state}>
        {({ page: data }) => (
          <>
            {data.items.length === 0 ? (
              <EmptyState title="Nothing here" icon={CheckCircle2} />
            ) : (
              <PaymentTable data={data} setOpenId={(id) => navigate(`/lecturer/payments/${id}`)} />
            )}
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
          </>
        )}
      </Loader>
    </Card>
  )
}
