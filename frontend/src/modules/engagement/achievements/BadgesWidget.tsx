import { Award } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { achievementsApi } from '../api/achievementsApi'
import { BadgeTile } from './BadgeTile'

/** Dashboard card with the newest badges. */
export function BadgesWidget() {
  const eng = useApi(achievementsApi.engagement, [])
  const badges = useApi(achievementsApi.badges, [])
  return (
    <Card title="My badges" icon={Award} actions={<Link to="/student/achievements">All achievements</Link>}>
      <Loader state={eng}>
        {(e) => (
          <div className="row" style={{ marginBottom: '0.75rem' }}>
            <Badge value="AI" label={`${e.xp} XP · Level ${e.level}`} />
            <Badge value="PENDING" label={`${e.currentStreak}-day streak`} />
          </div>
        )}
      </Loader>
      <Loader state={badges}>
        {(rows) => (
          <div className="badge-grid compact">
            {rows.slice(0, 6).map((b) => (
              <BadgeTile key={b.id} b={b} />
            ))}
          </div>
        )}
      </Loader>
    </Card>
  )
}
