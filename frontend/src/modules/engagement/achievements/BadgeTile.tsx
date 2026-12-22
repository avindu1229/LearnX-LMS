import { Award, Compass, Flame, Footprints, Layers, type LucideIcon, TrendingUp, Trophy } from 'lucide-react'
import { formatDate } from '../../../lib/format'
import type { BadgeItem } from '../api/achievementsApi'

/** The picture of each badge. */
const badgeIcons: Record<string, LucideIcon> = {
  footprints: Footprints,
  flame: Flame,
  trophy: Trophy,
  compass: Compass,
  'trending-up': TrendingUp,
  layers: Layers,
}

/** One badge: earned, or how far I am. */
export function BadgeTile({ b }: { b: BadgeItem }) {
  const Icon = badgeIcons[b.icon] ?? Award
  const pct = b.progress.target ? Math.round((b.progress.current / b.progress.target) * 100) : 0
  return (
    <div className={`badge-tile ${b.earned ? 'earned' : ''}`} title={b.description}>
      <span className="badge-medal">
        <Icon size={22} />
      </span>
      <strong>{b.name}</strong>
      <small className="muted">{b.description}</small>
      {b.earned ? (
        <small className="badge-earned">Earned {b.earnedAt ? formatDate(b.earnedAt) : ''}</small>
      ) : (
        <div className="mini-bar" aria-label={`${b.progress.current} of ${b.progress.target}`}>
          <span style={{ width: `${pct}%` }} />
          <small>
            {b.progress.current}/{b.progress.target}
          </small>
        </div>
      )}
    </div>
  )
}
