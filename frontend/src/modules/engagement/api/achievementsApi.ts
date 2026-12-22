import { api, query } from '../../../lib/api'
import type { Paged } from '../../courses/api/sharedTypes'

/** My XP, level and streak. */
export interface Engagement {
  xp: number
  level: number
  levelProgress: { current: number; target: number }
  currentStreak: number
  longestStreak: number
  lastActivityDate?: string | null
  badgesEarned: number
  badgesTotal: number
  xpThisWeek: number
}

/** One badge, and if I have it. */
export interface BadgeItem {
  id: number
  code: string
  name: string
  description: string
  icon: string
  earned: boolean
  earnedAt?: string | null
  progress: { current: number; target: number }
}

/** The top students of a course. */
export interface Leaderboard {
  entries: { rank: number; displayName: string; initials: string; xp: number; isMe: boolean }[]
  me?: { rank: number; xp: number } | null
}

/** One line of the XP history. */
export interface PointsEntry {
  id: number
  points: number
  sourceType: string
  description: string
  createdAt: string
}

/** Calls for XP, badges, streaks and the leaderboard. */
export const achievementsApi = {
  engagement: () => api.get<Engagement>('/me/engagement'),
  badges: () => api.get<BadgeItem[]>('/me/badges'),
  points: (page = 1) => api.get<Paged<PointsEntry>>(`/me/points/history${query({ page })}`),
  streak: (days = 84) =>
    api.get<{ currentStreak: number; longestStreak: number; days: { date: string; activities: number }[] }>(
      `/me/streak?days=${days}`,
    ),
  leaderboard: (courseId: number, period: string) =>
    api.get<Leaderboard>(`/courses/${courseId}/leaderboard?period=${period}`),
  adminEngagement: () =>
    api.get<{
      activeLearnersWeek: number
      xpAwardedWeek: number
      badgesAwardedWeek: number
      streakBuckets: { label: string; count: number }[]
      topBadges: { name: string; count: number }[]
    }>('/admin/engagement/overview'),
}
