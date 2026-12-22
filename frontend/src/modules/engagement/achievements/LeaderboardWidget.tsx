import { Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { achievementsApi } from '../api/achievementsApi'

/** Dashboard card: the top students of my first course. */
export function LeaderboardWidget() {
  const courses = useApi(coursesApi.mine, [])
  const cid = courses.data?.[0]?.id ?? 0
  const board = useApi(() => (cid ? achievementsApi.leaderboard(cid, 'WEEK') : Promise.resolve(null)), [cid])
  return (
    <Card
      title="Leaderboard this week"
      icon={Trophy}
      actions={<Link to="/student/leaderboard">See all</Link>}
    >
      {!cid && !courses.loading ? (
        <EmptyState title="Join a course to compete" />
      ) : (
        <Loader state={board}>
          {(b) =>
            !b || b.entries.length === 0 ? (
              <EmptyState title="No XP yet this week" />
            ) : (
              <ol className="leaderboard">
                {b.entries.slice(0, 5).map((e) => (
                  <li key={e.rank} className={e.isMe ? 'me' : undefined}>
                    <span className={`rank rank-${e.rank}`}>{e.rank}</span>
                    <span className="avatar-sm">{e.initials}</span>
                    <strong>
                      {e.displayName}
                      {e.isMe ? ' (you)' : ''}
                    </strong>
                    <span className="xp">{e.xp} XP</span>
                  </li>
                ))}
              </ol>
            )
          }
        </Loader>
      )}
    </Card>
  )
}
