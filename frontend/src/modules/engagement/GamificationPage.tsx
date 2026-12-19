import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Badge, Button, Card, EmptyState, Loader, PageHeader, StatCard } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { gamificationApi, type BadgeItem, type CheckInResult, type GamificationSummary } from './api'

function LevelProgress({ summary }: { summary: GamificationSummary }) {
  const span = Math.max(1, summary.nextLevelXp - summary.levelStartXp)
  const current = Math.max(0, summary.xp - summary.levelStartXp)
  const pct = Math.min(100, Math.round((current / span) * 100))

  return (
    <div className="xp-progress">
      <div className="xp-progress-meta">
        <span>Level {summary.level}</span>
        <span className="muted">{summary.xp} / {summary.nextLevelXp} XP</span>
      </div>
      <div className="xp-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function BadgeCard({ badge }: { badge: BadgeItem }) {
  return (
    <div className={`gamify-badge ${badge.earned ? 'earned' : 'locked'}`}>
      <div className="gamify-badge-icon" aria-hidden>{badge.icon}</div>
      <div className="gamify-badge-body">
        <div className="gamify-badge-title">
          <strong>{badge.name}</strong>
          <Badge value={badge.earned ? 'APPROVED' : 'DRAFT'} label={badge.earned ? 'Unlocked' : `+${badge.xpReward} XP`} />
        </div>
        <p className="muted">{badge.description}</p>
        {badge.earned && badge.earnedAt ? (
          <small className="muted">Earned {formatDateTime(badge.earnedAt)}</small>
        ) : null}
      </div>
    </div>
  )
}

export function GamificationPage() {
  const summaryState = useApi(gamificationApi.me, [])
  const leaderboardState = useApi(() => gamificationApi.leaderboard(15), [])
  const [checkingIn, setCheckingIn] = useState(false)
  const [checkInMsg, setCheckInMsg] = useState<string | null>(null)
  const [checkInError, setCheckInError] = useState<string | null>(null)

  const handleCheckIn = async () => {
    setCheckingIn(true)
    setCheckInError(null)
    setCheckInMsg(null)
    try {
      const res: CheckInResult = await gamificationApi.checkIn()
      if (res.alreadyCheckedIn) {
        setCheckInMsg('You have already completed your daily study check-in today.')
      } else {
        const badgesText = res.newlyEarnedBadges.length > 0
          ? ` Unlocked: ${res.newlyEarnedBadges.map((b) => `${b.icon} ${b.name}`).join(', ')}.`
          : ''
        setCheckInMsg(`Daily check-in complete! +${res.xpEarned} XP earned.${badgesText}`)
      }
      summaryState.reload()
      leaderboardState.reload()
    } catch (err) {
      setCheckInError(err instanceof Error ? err.message : 'Failed to complete check-in.')
    } finally {
      setCheckingIn(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Achievements & Leaderboard"
        subtitle="Track your XP, study streaks, unlocked badges and class ranking."
        actions={
          <Button
            onClick={handleCheckIn}
            loading={checkingIn}
            disabled={summaryState.data?.checkedInToday}
          >
            {summaryState.data?.checkedInToday ? 'Checked in today ✓' : 'Daily study check-in (+20 XP)'}
          </Button>
        }
      />

      {checkInError ? <Alert kind="error">{checkInError}</Alert> : null}
      {checkInMsg ? <Alert kind="success">{checkInMsg}</Alert> : null}

      <Loader state={summaryState}>
        {(summary) => {
          const earnedCount = summary.badges.filter((b) => b.earned).length
          return (
            <div className="stack">
              <div className="stats">
                <StatCard label="Total XP" value={`${summary.xp} XP`} tone="blue" />
                <StatCard label="Current Level" value={`Level ${summary.level}`} />
                <StatCard label="Current Streak" value={`${summary.currentStreak} day${summary.currentStreak === 1 ? '' : 's'}`} tone="amber" />
                <StatCard label="Longest Streak" value={`${summary.longestStreak} day${summary.longestStreak === 1 ? '' : 's'}`} tone="green" />
                <StatCard label="Badges Unlocked" value={`${earnedCount} / ${summary.badges.length}`} />
              </div>

              <Card title="Level progress">
                <LevelProgress summary={summary} />
              </Card>

              <Card title="Badges">
                {summary.badges.length === 0 ? <EmptyState title="No badges configured" /> : (
                  <div className="gamify-badge-grid">
                    {summary.badges.map((b) => <BadgeCard key={b.code} badge={b} />)}
                  </div>
                )}
              </Card>

              <div className="grid-2">
                <Card title="Leaderboard">
                  <Loader state={leaderboardState}>
                    {(lb) => lb.entries.length === 0 ? <EmptyState title="No students ranked yet" /> : (
                      <>
                        <div className="table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Rank</th>
                                <th>Student</th>
                                <th>Level</th>
                                <th>Streak</th>
                                <th>XP</th>
                              </tr>
                            </thead>
                            <tbody>
                              {lb.entries.map((entry) => (
                                <tr key={entry.userId} className={entry.isCurrentUser ? 'highlight-row' : undefined}>
                                  <td><strong>#{entry.rank}</strong></td>
                                  <td>
                                    {entry.fullName}
                                    {entry.isCurrentUser ? <> <Badge value="student" label="You" /></> : null}
                                  </td>
                                  <td>Lv. {entry.level}</td>
                                  <td>🔥 {entry.currentStreak}d</td>
                                  <td><strong>{entry.xp}</strong></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {lb.currentUser && !lb.entries.some((e) => e.isCurrentUser) ? (
                          <p className="muted" style={{ marginTop: '0.75rem' }}>
                            Your rank: <strong>#{lb.currentUser.rank}</strong> ({lb.currentUser.xp} XP)
                          </p>
                        ) : null}
                      </>
                    )}
                  </Loader>
                </Card>

                <Card title="Recent XP activity">
                  {summary.recentActivity.length === 0 ? (
                    <EmptyState title="No XP activity yet">Complete a daily study check-in to earn your first XP.</EmptyState>
                  ) : (
                    <ul className="list">
                      {summary.recentActivity.map((tx) => (
                        <li key={tx.id}>
                          <div>
                            <strong>{tx.reason}</strong>
                            <small className="muted" style={{ display: 'block' }}>{formatDateTime(tx.createdAt)}</small>
                          </div>
                          <Badge value="APPROVED" label={`+${tx.amount} XP`} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          )
        }}
      </Loader>
    </>
  )
}

export function GamificationWidget() {
  const state = useApi(gamificationApi.me, [])
  const [checkingIn, setCheckingIn] = useState(false)

  const handleCheckIn = async () => {
    setCheckingIn(true)
    try {
      await gamificationApi.checkIn()
      state.reload()
    } finally {
      setCheckingIn(false)
    }
  }

  return (
    <Card title="My achievements" actions={<Link to="/student/gamification">View all</Link>}>
      <Loader state={state}>
        {(summary) => {
          const earnedCount = summary.badges.filter((b) => b.earned).length
          return (
            <div className="stack">
              <dl className="details">
                <dt>XP &amp; Level</dt><dd><strong>{summary.xp} XP</strong> · Level {summary.level}</dd>
                <dt>Study streak</dt><dd>🔥 {summary.currentStreak} day{summary.currentStreak === 1 ? '' : 's'} (best: {summary.longestStreak})</dd>
                <dt>Badges</dt><dd>🏆 {earnedCount} / {summary.badges.length} unlocked</dd>
              </dl>
              <LevelProgress summary={summary} />
              <div>
                <Button
                  variant={summary.checkedInToday ? 'secondary' : 'primary'}
                  loading={checkingIn}
                  disabled={summary.checkedInToday}
                  onClick={handleCheckIn}
                >
                  {summary.checkedInToday ? 'Checked in today ✓' : 'Daily study check-in (+20 XP)'}
                </Button>
              </div>
            </div>
          )
        }}
      </Loader>
    </Card>
  )
}
