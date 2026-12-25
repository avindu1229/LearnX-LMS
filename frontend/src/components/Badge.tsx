import { humanize } from '../lib/format'

/** Which colour each status gets. */
const badgeTone: Record<string, string> = {
  ACTIVE: 'green',
  APPROVED: 'green',
  PUBLISHED: 'green',
  PENDING: 'amber',
  PENDING_PAYMENT: 'amber',
  DRAFT: 'amber',
  SUSPENDED: 'red',
  REJECTED: 'red',
  LOGIN_FAILED: 'red',
  LOGIN_BLOCKED: 'red',
  DEACTIVATED: 'gray',
  ARCHIVED: 'gray',
  HIDDEN: 'red',
  CANCELLED: 'gray',
  SCHEDULED: 'blue',
  UPCOMING: 'blue',
  OPEN: 'green',
  CLOSED: 'gray',
  IN_PROGRESS: 'amber',
  SUBMITTED: 'blue',
  AUTO_SUBMITTED: 'blue',
  IMPORTANT: 'amber',
  URGENT: 'red',
  AWAITING_SLIP: 'amber',
  VERIFIED: 'teal',
  RELEASED: 'green',
  NORMAL: 'green',
  REVIEW_RECOMMENDED: 'amber',
  AI: 'violet',
  EASY: 'green',
  MEDIUM: 'amber',
  HARD: 'red',
  student: 'teal',
  lecturer: 'blue',
  admin: 'slate',
}

/** Coloured label for a status, role or event code. */
export function Badge({ value, label }: { value: string; label?: string }) {
  return <span className={`badge badge-${badgeTone[value] ?? 'gray'}`}>{label ?? humanize(value)}</span>
}
