import { Zap } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { humanize } from '../../../lib/format'

/** Dashboard card: buttons for common admin work. */
export function QuickAdminActionsWidget() {
  return (
    <Card title="Quick actions" icon={Zap}>
      <div className="form">
        <Link className="btn btn-primary" to="/admin/lecturers/new">
          + Create lecturer account
        </Link>
        <Link className="btn btn-secondary" to="/admin/users?status=SUSPENDED">
          {humanize('SUSPENDED')} accounts
        </Link>
        <Link className="btn btn-secondary" to="/admin/activity">
          Security activity
        </Link>
      </div>
    </Card>
  )
}
