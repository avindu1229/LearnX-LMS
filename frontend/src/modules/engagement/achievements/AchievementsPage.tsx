import { Award, Flame } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { achievementsApi } from '../api/achievementsApi'
import { BadgeTile } from './BadgeTile'
import { EngagementTiles } from './EngagementTiles'
import { StreakGrid } from './StreakGrid'
import { XpHistoryCard } from './XpHistoryCard'

/** My XP, badges and learning days. */
export function AchievementsPage() {
  const eng = useApi(achievementsApi.engagement, [])
  const badges = useApi(achievementsApi.badges, [])
  const streak = useApi(() => achievementsApi.streak(84), [])
  const [page, setPage] = useState(1)
  const history = useApi(() => achievementsApi.points(page), [page])
  return (
    <>
      <PageHeader
        title="Achievements"
        subtitle="You earn XP for learning: reading materials, practising, using flashcards and finishing exams."
      />
      <Loader state={eng}>{(e) => <EngagementTiles engagement={e} />}</Loader>
      <div className="grid-2">
        <Card title="Badges" icon={Award}>
          <Loader state={badges}>
            {(rows) => (
              <div className="badge-grid">
                {rows.map((b) => (
                  <BadgeTile key={b.id} b={b} />
                ))}
              </div>
            )}
          </Loader>
        </Card>
        <div className="stack">
          <Card title="Learning days (last 12 weeks)" icon={Flame}>
            <Loader state={streak}>
              {(s) => (
                <>
                  <StreakGrid days={s.days} />
                  <p className="muted">
                    A day counts when you do at least one learning activity (Sri Lanka time).
                  </p>
                </>
              )}
            </Loader>
          </Card>
          <XpHistoryCard history={history} setPage={setPage} />
        </div>
      </div>
    </>
  )
}
