import { Award, Flame, Star, Zap } from 'lucide-react'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import { StatCard } from '../../../components/StatCard'
import type { Engagement } from '../api/achievementsApi'

/** Four tiles: XP, level, streak and badges. */
export function EngagementTiles({ engagement }: { engagement: Engagement }) {
  return (
    <Stagger className="grid-3" style={{ marginBottom: '1rem' }}>
      <StaggerItem>
        <StatCard
          label="Total XP"
          value={engagement.xp}
          icon={Zap}
          tone="violet"
          hint={`${engagement.xpThisWeek} XP this week`}
        />
      </StaggerItem>
      <LevelTile engagement={engagement} />
      <StaggerItem>
        <StatCard
          label="Study streak"
          value={engagement.currentStreak}
          suffix=" days"
          icon={Flame}
          tone="amber"
          hint={`Best: ${engagement.longestStreak} days`}
        />
      </StaggerItem>
      <StaggerItem>
        <StatCard
          label="Badges"
          value={`${engagement.badgesEarned} / ${engagement.badgesTotal}`}
          icon={Award}
          tone="green"
        />
      </StaggerItem>
    </Stagger>
  )
}

/** My level, and how much XP is missing for the next one. */
function LevelTile({ engagement }: { engagement: Engagement }) {
  return (
    <StaggerItem>
      <div className="stat stat-blue">
        <div className="stat-top">
          <span className="stat-label">Level {engagement.level}</span>
          <span className="stat-icon">
            <Star size={17} />
          </span>
        </div>
        <strong className="stat-value">
          {engagement.levelProgress.current}
          <small className="muted"> / {engagement.levelProgress.target} XP</small>
        </strong>
        <div className="mini-bar">
          <span
            style={{
              width: `${Math.min(100, (engagement.levelProgress.current / Math.max(1, engagement.levelProgress.target)) * 100)}%`,
            }}
          />
        </div>
      </div>
    </StaggerItem>
  )
}
