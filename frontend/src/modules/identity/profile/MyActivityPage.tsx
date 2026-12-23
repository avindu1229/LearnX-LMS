import { useState } from 'react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { profileApi } from '../api/profileApi'
import { ActivityTable } from '../shared/ActivityTable'

/** What happened in my account. */
export function MyActivityPage() {
  const [page, setPage] = useState(1)
  const state = useApi(() => profileApi.myActivity(page), [page])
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
