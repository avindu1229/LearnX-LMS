import { Lock, Store } from 'lucide-react'
import { Link } from 'react-router'
import { formatMonth } from '../../../lib/format'

/** Shown on a month that the student does not have. Buying is a part of Module 5, so this is only a link. */
export function LockedMonth({ period }: { period: string }) {
  return (
    <div className="locked-month">
      <Lock size={20} />
      <div>
        <strong>{formatMonth(period)} is locked</strong>
        <p>
          You can see what is inside, but not open it. Months are sold in the Course marketplace. If this
          month is not there, ask the LearnX office.
        </p>
      </div>
      <Link className="btn btn-secondary" to="/student/register-courses">
        <Store size={16} /> Course marketplace
      </Link>
    </div>
  )
}
