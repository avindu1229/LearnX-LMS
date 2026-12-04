import { useState } from 'react'
import { Async, DataTable, GlassCard, Notice, PageHeader, StatusBadge, when } from '../../shared/components/ui.tsx'
import { useAsync } from '../../shared/useAsync.ts'
import { adminApi, type ApprovalFilter } from './adminApi.ts'

const filters: ApprovalFilter[] = ['pending', 'approved', 'rejected', 'all']

function ApprovalList({ filter }: { filter: ApprovalFilter }) {
  const requests = useAsync(() => adminApi.approvals(filter))
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function decide(id: number, decision: 'approve' | 'reject') {
    setBusy(id)
    setError('')
    try {
      await adminApi.review(id, decision)
      requests.reload()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(null)
  }

  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      <Async state={requests}>
        {(rows) => (
          <DataTable
            rows={rows}
            empty={filter === 'pending' ? 'No teachers are waiting for approval.' : 'No requests to show.'}
            columns={[
              { header: 'Teacher', cell: (r) => <><strong>{r.fullName}</strong><br /><small className="muted">{r.email}</small></> },
              { header: 'Subject', cell: (r) => r.subject ?? '—' },
              { header: 'Qualification', cell: (r) => r.qualification ?? '—' },
              { header: 'Requested', cell: (r) => when(r.requestedAt) },
              { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
              {
                header: 'Action',
                cell: (r) =>
                  r.status === 'pending' ? (
                    <span className="row-actions">
                      <button className="btn small" disabled={busy === r.id} onClick={() => decide(r.id, 'approve')}>Approve</button>
                      <button className="btn small danger" disabled={busy === r.id} onClick={() => decide(r.id, 'reject')}>Reject</button>
                    </span>
                  ) : (
                    <small className="muted">{r.reviewedBy ? `by ${r.reviewedBy}` : ''}</small>
                  ),
              },
            ]}
          />
        )}
      </Async>
    </>
  )
}

export function ApprovalsPage() {
  const [filter, setFilter] = useState<ApprovalFilter>('pending')
  return (
    <>
      <PageHeader title="Teacher approvals" subtitle="Teachers cannot sign in until you approve them." />
      <GlassCard>
        <div className="filters" role="group" aria-label="Filter requests">
          {filters.map((f) => (
            <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
        <ApprovalList key={filter} filter={filter} />
      </GlassCard>
    </>
  )
}
