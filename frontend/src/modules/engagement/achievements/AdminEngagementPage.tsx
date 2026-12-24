import { Award, Flame, Trophy, Users, Zap } from 'lucide-react'
import { Card } from '../../../components/Card'
import { BarCompare } from '../../../components/charts/BarCompare'
import { Donut } from '../../../components/charts/Donut'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { StatCard } from '../../../components/StatCard'
import { useApi } from '../../../lib/useApi'
import { achievementsApi } from '../api/achievementsApi'

/** For the admin: how active all students are. */
export function AdminEngagementPage() {
  const state = useApi(achievementsApi.adminEngagement, [])
  return (
    <>
      <PageHeader
        title="Engagement"
        subtitle="How actively students are learning across LearnX, from XP, streaks and badges."
      />
      <Loader state={state}>
        {(d) => (
          <div className="stack">
            <div className="grid-3">
              <StatCard
                label="Active learners (7 days)"
                value={d.activeLearnersWeek}
                icon={Users}
                tone="blue"
              />
              <StatCard label="XP earned (7 days)" value={d.xpAwardedWeek} icon={Zap} tone="violet" />
              <StatCard
                label="Badges earned (7 days)"
                value={d.badgesAwardedWeek}
                icon={Award}
                tone="green"
              />
            </div>
            <div className="grid-2">
              <Card title="Current study streaks" icon={Flame}>
                <BarCompare
                  data={d.streakBuckets.map((b) => ({ label: b.label, students: b.count }))}
                  xKey="label"
                  series={[{ key: 'students', label: 'Students' }]}
                />
              </Card>
              <Card title="Most earned badges" icon={Trophy}>
                {d.topBadges.every((b) => b.count === 0) ? (
                  <EmptyState title="No badges earned yet" />
                ) : (
                  <Donut
                    data={d.topBadges
                      .filter((b) => b.count > 0)
                      .map((b) => ({ name: b.name, value: b.count }))}
                    centerLabel="badges"
                  />
                )}
              </Card>
            </div>
          </div>
        )}
      </Loader>
    </>
  )
}
