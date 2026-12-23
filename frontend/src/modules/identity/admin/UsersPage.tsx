import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { usersApi } from '../api/usersApi'
import { UserFilters } from './UserFilters'
import { UserTable } from './UserTable'

/** For the admin: all accounts. */
export function UsersPage() {
  const [params, setParams] = useSearchParams()
  const role = params.get('role') ?? ''
  const status = params.get('status') ?? ''
  const page = Number(params.get('page') ?? 1)
  const [search, setSearch] = useState(params.get('search') ?? '')
  const appliedSearch = params.get('search') ?? ''

  const state = useApi(
    () => usersApi.users({ search: appliedSearch, role, status, page }),
    [appliedSearch, role, status, page],
  )

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  return (
    <>
      <PageHeader
        title="User management"
        subtitle="Search users, check their status and manage accounts."
        actions={
          <Link className="btn btn-primary" to="/admin/lecturers/new">
            + Create lecturer
          </Link>
        }
      />
      <Card>
        <UserFilters update={update} search={search} setSearch={setSearch} role={role} status={status} />
        <Loader state={state}>
          {(data) =>
            data.items.length === 0 ? (
              <EmptyState title="No users found" />
            ) : (
              <>
                <UserTable data={data} />
                <Pagination
                  page={data.page}
                  pageSize={data.pageSize}
                  total={data.total}
                  onPage={(p) => update({ page: String(p) })}
                />
              </>
            )
          }
        </Loader>
      </Card>
    </>
  )
}
