import { Store } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { marketplaceApi } from '../api/marketplaceApi'
import type { Payment } from '../api/paymentsApi'
import { CatalogCard } from './CatalogCard'
import { EnrolWindow } from './EnrolWindow'
import { MarketplaceTop } from './MarketplaceTop'
import { SubjectButtons } from './SubjectButtons'

/** All courses that a student can buy. */
export function MarketplacePage() {
  const [search, setSearch] = useState('')
  const [subject, setSubject] = useState('')
  const [page, setPage] = useState(1)
  const [order, setOrder] = useState<Payment | null>(null)
  const state = useApi(
    () => marketplaceApi.catalog({ search: search || undefined, subject: subject || undefined, page }),
    [search, subject, page],
  )
  return (
    <div className="stack">
      <MarketplaceTop
        onSearch={(text) => {
          setPage(1)
          setSearch(text)
        }}
      />
      <SubjectButtons
        chosen={subject}
        onChoose={(name) => {
          setPage(1)
          setSubject(name)
        }}
      />
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <Card>
              <EmptyState title="No courses found" icon={Store}>
                {search || subject ? 'Try another search or subject.' : 'New courses will show here soon.'}
              </EmptyState>
            </Card>
          ) : (
            <>
              <Stagger className="course-grid market-grid">
                {data.items.map((c) => (
                  <StaggerItem key={c.id}>
                    <CatalogCard course={c} onOrder={setOrder} onChange={state.reload} />
                  </StaggerItem>
                ))}
              </Stagger>
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
      <EnrolWindow
        order={order}
        onClose={() => {
          setOrder(null)
          state.reload()
        }}
      />
    </div>
  )
}
