import type { AccountStatus } from '../../../app/types'

/** Which buttons an account gets in each status. */
export const actions: Record<
  AccountStatus,
  { to: AccountStatus; label: string; variant: 'primary' | 'secondary' | 'danger' }[]
> = {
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
