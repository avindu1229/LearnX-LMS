import type { TopicStatus, Trend } from '../api/progressApi'

/** The topic statuses in words. */
export const statusLabel: Record<TopicStatus, string> = {
  WEAK: 'Weak',
  NEEDS_IMPROVEMENT: 'Needs work',
  GOOD: 'Good',
  STRONG: 'Strong',
}

/** The trends in words. */
export const trendLabel: Record<Trend, string> = {
  IMPROVING: 'Improving',
  STABLE: 'Steady',
  DECLINING: 'Dropping',
  NOT_ENOUGH_DATA: 'Not enough results yet',
}
