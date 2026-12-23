import { Badge } from '../../../components/Badge'
import { formatDate } from '../../../lib/format'
import type { Profile } from '../api/profileApi'

/** The details that the person cannot change. */
export function AccountDetails({ profile }: { profile: Profile }) {
  return (
    <dl className="details">
      <dt>Email</dt>
      <dd>{profile.email}</dd>
      <dt>Role</dt>
      <dd>
        <Badge value={profile.role} />
      </dd>
      <dt>Status</dt>
      <dd>
        <Badge value={profile.status} />
      </dd>
      {profile.studentNumber ? (
        <>
          <dt>Student number</dt>
          <dd>{profile.studentNumber}</dd>
        </>
      ) : null}
      {profile.lecturerNumber ? (
        <>
          <dt>Lecturer ID</dt>
          <dd>{profile.lecturerNumber}</dd>
        </>
      ) : null}
      <dt>Member since</dt>
      <dd>{formatDate(profile.createdAt)}</dd>
    </dl>
  )
}
