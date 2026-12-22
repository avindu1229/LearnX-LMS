import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  Badge,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  Pagination,
  SelectField,
  TextField,
} from '../../../components/ui'
import { formatDate } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { identityApi } from '../api'

export function UsersPage() {
  const [params, setParams] = useSearchParams()
  const role = params.get('role') ?? ''
  const status = params.get('status') ?? ''
  const page = Number(params.get('page') ?? 1)
  const [search, setSearch] = useState(params.get('search') ?? '')
  const appliedSearch = params.get('search') ?? ''

  const state = useApi(
    () => identityApi.users({ search: appliedSearch, role, status, page }),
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
        <form
          className="toolbar"
          onSubmit={(e) => {
            e.preventDefault()
            update({ search })
          }}
        >
          <TextField
            label="Search"
            name="search"
            placeholder="Name, email or ID number"
            maxLength={100}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={() => update({ search })}
          />
          <SelectField
            label="Role"
            name="role"
            value={role}
            onChange={(e) => update({ role: e.target.value })}
          >
            <option value="">All roles</option>
            <option value="student">Student</option>
            <option value="lecturer">Lecturer</option>
            <option value="admin">Admin</option>
          </SelectField>
          <SelectField
            label="Status"
            name="status"
            value={status}
            onChange={(e) => update({ status: e.target.value })}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </SelectField>
        </form>
        <Loader state={state}>
          {(data) =>
            data.items.length === 0 ? (
              <EmptyState title="No users found" />
            ) : (
              <>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>ID number</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Joined</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <strong>{u.fullName}</strong>
                          </td>
                          <td>{u.email}</td>
                          <td className="muted">{u.studentNumber ?? u.lecturerNumber ?? '—'}</td>
                          <td>
                            <Badge value={u.role} />
                          </td>
                          <td>
                            <Badge value={u.status} />
                          </td>
                          <td className="muted">{formatDate(u.createdAt)}</td>
                          <td>
                            <Link to={`/admin/users/${u.id}`}>View</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
