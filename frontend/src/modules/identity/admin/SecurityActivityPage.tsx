import { useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { SelectField } from '../../../components/FormFields'
import { humanize } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { ACTIVITY_TYPES, usersApi } from '../api/usersApi'
import { ActivityTable } from '../shared/ActivityTable'

/** Page where the admin sees sign-ins and account changes, with filters. */
export function SecurityActivityPage() {
  const [params, setParams] = useSearchParams()
  const type = params.get('type') ?? ''
  const userId = params.get('userId') ? Number(params.get('userId')) : undefined
  const page = Number(params.get('page') ?? 1)
  const state = useApi(() => usersApi.activity({ type, userId, page }), [type, userId, page])

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  return (
    <>
      <PageHeader
        title="Security activity"
        subtitle={
          userId
            ? `Showing one account only.`
            : 'Sign-ins, failed attempts and account changes across the platform.'
        }
      />
      <Card>
        <div className="toolbar">
          <SelectField
            label="Event"
            name="type"
            value={type}
            onChange={(e) => update('type', e.target.value)}
          >
            <option value="">All events</option>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </SelectField>
          {userId ? (
            <button className="btn btn-ghost" onClick={() => update('userId', '')}>
              Show all accounts
            </button>
          ) : null}
        </div>
        <Loader state={state}>
          {(data) => (
            <>
              <ActivityTable items={data.items} showUser />
              <Pagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPage={(p) => update('page', String(p))}
              />
            </>
          )}
        </Loader>
      </Card>
    </>
  )
}
