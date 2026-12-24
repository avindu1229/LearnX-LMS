import { BadgeCheck, CheckCircle2, Receipt, Upload, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { StatCard } from '../../../components/StatCard'
import { useApi } from '../../../lib/useApi'
import { paymentsApi } from '../api/paymentsApi'
import { PaymentFilters } from './PaymentFilters'
import { PaymentSettingsCard } from './PaymentSettingsCard'
import { PaymentTable } from './PaymentTable'
import { ReviewPaymentModal } from './ReviewPaymentModal'

/** For the admin: all payments that need a check. */
export function AdminPaymentsPage() {
  const [status, setStatus] = useState('PENDING')
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(0)
  const state = useApi(
    () => paymentsApi.adminPayments({ status: status || undefined, search: applied || undefined, page }),
    [status, applied, page],
  )
  return (
    <>
      <PageHeader
        title="Payment verification"
        subtitle="Check each slip against the bank statement, then activate the month for the student."
      />
      <Loader state={state}>
        {({ counts, page: data }) => (
          <div className="stack">
            <div className="grid-3">
              <StatCard label="Waiting for review" value={counts.pending} tone="amber" icon={Receipt} />
              <StatCard label="Approved today" value={counts.approvedToday} tone="green" icon={BadgeCheck} />
              <StatCard label="Rejected" value={counts.rejected} tone="red" icon={XCircle} />
              <StatCard label="Enrolled, no slip yet" value={counts.awaitingSlip} tone="sky" icon={Upload} />
            </div>
            <PaymentSettingsCard />
            <Card>
              <PaymentFilters
                setPage={setPage}
                setApplied={setApplied}
                search={search}
                status={status}
                setStatus={setStatus}
                setSearch={setSearch}
              />
              {data.items.length === 0 ? (
                <EmptyState title="Nothing here" icon={CheckCircle2}>
                  No payments match.
                </EmptyState>
              ) : (
                <PaymentTable data={data} setOpenId={setOpenId} />
              )}
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </Card>
          </div>
        )}
      </Loader>
      <ReviewPaymentModal openId={openId} setOpenId={setOpenId} state={state} />
    </>
  )
}
