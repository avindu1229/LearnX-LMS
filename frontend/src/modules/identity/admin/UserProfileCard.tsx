import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { formatDate } from '../../../lib/format'
import type { Profile } from '../api/profileApi'

/** The details of the account. */
export function ProfileCard({ profile: p }: { profile: Profile }) {
  return (
    <Card title={p.fullName}>
      <dl className="details">
        <dt>Email</dt>
        <dd>{p.email}</dd>
        <dt>Role</dt>
        <dd>
          <Badge value={p.role} label={p.isSuperAdmin ? 'Super admin' : undefined} />
        </dd>
        <dt>Status</dt>
        <dd>
          <Badge value={p.status} />
        </dd>
        {p.studentNumber ? (
          <>
            <dt>Student number</dt>
            <dd>{p.studentNumber}</dd>
          </>
        ) : null}
        {p.institution ? (
          <>
            <dt>Institution</dt>
            <dd>{p.institution}</dd>
          </>
        ) : null}
        {p.lecturerNumber ? (
          <>
            <dt>Lecturer ID</dt>
            <dd>{p.lecturerNumber}</dd>
          </>
        ) : null}
        {p.department ? (
          <>
            <dt>Department</dt>
            <dd>{p.department}</dd>
          </>
        ) : null}
        {p.qualification ? (
          <>
            <dt>Qualification</dt>
            <dd>{p.qualification}</dd>
          </>
        ) : null}
        {p.approvalStatus ? (
          <>
            <dt>Approval</dt>
            <dd>
              <Badge value={p.approvalStatus} />
            </dd>
          </>
        ) : null}
        {p.reviewReason ? (
          <>
            <dt>Reason</dt>
            <dd>{p.reviewReason}</dd>
          </>
        ) : null}
        <dt>Joined</dt>
        <dd>{formatDate(p.createdAt)}</dd>
      </dl>
    </Card>
  )
}
