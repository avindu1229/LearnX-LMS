import { useState } from 'react'
import { Card, Loader, PageHeader, Pagination } from '../../../components/ui'
import { useApi } from '../../../lib/useApi'
import { identityApi } from '../api'
import { ActivityTable } from '../components/ActivityTable'

export function MyActivityPage() {
  const [page, setPage] = useState(1)
  const state = useApi(() => identityApi.myActivity(page), [page])
  return (
    <>
      <PageHeader
        title="Account activity"
        subtitle="Sign-ins, password changes and other security events on your account. If something looks wrong, change your password."
      />
      <Card>
        <Loader state={state}>
          {(data) => (
            <>
              <ActivityTable items={data.items} />
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )}
        </Loader>
      </Card>
    </>
  )
}
