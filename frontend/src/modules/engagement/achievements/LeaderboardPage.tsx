import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { Tabs } from '../../../components/Tabs'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../../courses/api/coursesApi'
import { achievementsApi } from '../api/achievementsApi'

/** The most active students of a course. */
export function LeaderboardPage() {
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(0)
  const [period, setPeriod] = useState<'WEEK' | 'MONTH' | 'ALL'>('WEEK')
  const cid = courseId || courses.data?.[0]?.id || 0
  const board = useApi(
    () => (cid ? achievementsApi.leaderboard(cid, period) : Promise.resolve(null)),
    [cid, period],
  )
  return (
    <>
      <PageHeader
        title="Leaderboard"
        subtitle="Ranked by XP earned in this course. Only first names and initials are shown, never marks."
      />
      <Card>
        <div className="row-between" style={{ alignItems: 'end', marginBottom: '1rem' }}>
          <SelectField label="Course" value={cid} onChange={(e) => setCourseId(Number(e.target.value))}>
            {(courses.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </SelectField>
          <Tabs
            value={period}
            onChange={setPeriod}
            tabs={[
              { value: 'WEEK', label: 'This week' },
              { value: 'MONTH', label: 'This month' },
              { value: 'ALL', label: 'All time' },
            ]}
          />
        </div>
        {!cid && !courses.loading ? (
          <EmptyState title="No courses yet" icon={Trophy}>
            Register for a course to join its leaderboard.
          </EmptyState>
        ) : (
          <Loader state={board}>
            {(b) =>
              !b || b.entries.length === 0 ? (
                <EmptyState title="No XP yet in this period" icon={Trophy} />
              ) : (
                <>
                  <ol className="leaderboard">
                    {b.entries.map((e) => (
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
                  {b.me && !b.entries.some((e) => e.isMe) ? (
                    <p className="muted">
                      Your position: #{b.me.rank} with {b.me.xp} XP.
                    </p>
                  ) : null}
                </>
              )
            }
          </Loader>
        )}
      </Card>
    </>
  )
}
