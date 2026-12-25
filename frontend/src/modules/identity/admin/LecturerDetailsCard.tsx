import { Card } from '../../../components/Card'
import type { Profile } from '../api/profileApi'
import { LecturerDetailsList } from './LecturerDetailsList'

/** For the admin: what the lecturer wrote about the qualifications and the teaching. */
export function LecturerDetailsCard({ profile }: { profile: Profile }) {
  return (
    <Card title="Teaching details">
      <LecturerDetailsList profile={profile} />
    </Card>
  )
}
