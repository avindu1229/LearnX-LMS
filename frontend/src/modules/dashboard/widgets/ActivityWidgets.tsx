import { Flame } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { Heatmap } from './Heatmap'

/** Dashboard card: on which days I studied. */
export function StudyHeatmapWidget() {
  const state = useApi(dashboardApi.student, [])
  return (
    <Card title="Study activity" icon={Flame}>
      <Loader state={state}>
        {(d) => (
          <Heatmap
            weeks={d.heatmap.weeks}
            unit="activities"
            label="Study activity"
            side={{ value: d.heatmap.longestStreak, text: 'longest streak (days)' }}
          />
        )}
      </Loader>
    </Card>
  )
}

/** Dashboard card: on which days my students were active. */
export function ClassActivityWidget() {
  const state = useApi(dashboardApi.lecturer, [])
  return (
    <Card title="Class activity" icon={Flame}>
      <Loader state={state}>
        {(d) => (
          <Heatmap
            weeks={d.activity.weeks}
            unit="activities"
            label="Class activity"
            side={{ value: d.activity.activeStudentsWeek, text: 'students active this week' }}
          />
        )}
      </Loader>
    </Card>
  )
}
