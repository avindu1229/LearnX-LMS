import { UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'

/** Dashboard card: my account. */
export function AccountWidget() {
  const user = useCurrentUser()
  return (
    <Card title="My account" icon={UserRound} actions={<Link to="/profile">Edit profile</Link>}>
      <dl className="details">
        <dt>Name</dt>
        <dd>{user.fullName}</dd>
        <dt>Email</dt>
        <dd>{user.email}</dd>
        <dt>Role</dt>
        <dd>
          <Badge value={user.role} />
        </dd>
        <dt>Status</dt>
        <dd>
          <Badge value={user.status} />
        </dd>
      </dl>
    </Card>
  )
}
