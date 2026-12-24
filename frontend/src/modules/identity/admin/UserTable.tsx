import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { formatDate } from '../../../lib/format'
import type { Paged } from '../../courses/api/sharedTypes'
import type { Profile } from '../api/profileApi'

/** One page of users. */
export function UserTable({ data }: { data: Paged<Profile> }) {
  return (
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
            <UserRow key={u.id} user={u} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** One user in the list. */
function UserRow({ user }: { user: Profile }) {
  return (
    <tr>
      <td>
        <strong>{user.fullName}</strong>
      </td>
      <td>{user.email}</td>
      <td className="muted">{user.studentNumber ?? user.lecturerNumber ?? '—'}</td>
      <td>
        <Badge value={user.role} label={user.isSuperAdmin ? 'Super admin' : undefined} />
      </td>
      <td>
        <Badge value={user.status} />
      </td>
      <td className="muted">{formatDate(user.createdAt)}</td>
      <td>
        <Link to={`/admin/users/${user.id}`}>View</Link>
      </td>
    </tr>
  )
}
