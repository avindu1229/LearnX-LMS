import type { AccountStatus, CurrentUser } from '../../../app/types'
import type { Profile } from '../api/profileApi'

/** One button that changes the status. */
type StatusAction = { to: AccountStatus; label: string; variant: 'primary' | 'secondary' | 'danger' }

/** Which buttons an account gets in each status. */
const actions: Record<AccountStatus, StatusAction[]> = {
  ACTIVE: [
    { to: 'SUSPENDED', label: 'Suspend', variant: 'secondary' },
    { to: 'DEACTIVATED', label: 'Deactivate', variant: 'danger' },
  ],
  SUSPENDED: [
    { to: 'ACTIVE', label: 'Reactivate', variant: 'primary' },
    { to: 'DEACTIVATED', label: 'Deactivate', variant: 'danger' },
  ],
  DEACTIVATED: [{ to: 'ACTIVE', label: 'Reactivate', variant: 'primary' }],
  PENDING: [],
}

/** True for a lecturer who was not approved (still waiting, or rejected). */
export function needsApproval(profile: Profile) {
  return profile.role === 'lecturer' && profile.approvalStatus !== 'APPROVED'
}

/** The buttons for this account. A lecturer who is not approved gets no "Reactivate". */
export function actionsFor(profile: Profile) {
  const buttons = actions[profile.status]
  return needsApproval(profile) ? buttons.filter((a) => a.to !== 'ACTIVE') : buttons
}

/** Tells why I cannot change this account, or null when I can. The backend checks this too. */
export function whyLocked(profile: Profile, me: CurrentUser): string | null {
  if (profile.id === me.id) return 'You cannot change the status of your own account.'
  if (profile.role === 'admin' && !me.isSuperAdmin) return 'Only a super admin can change an admin account.'
  return null
}
