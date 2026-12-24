import { Radio } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { LiveList } from './LiveList'

/** Dashboard card: what happens on LearnX now. */
export function LiveActivityWidget() {
  const state = useApi(dashboardApi.admin, [])
  return (
    <Card
      title={
        <span className="live-title">
          Live activity{' '}
          <span className="live-pill">
            <Radio size={12} />
            Live
          </span>
        </span>
      }
      icon={Radio}
    >
      <Loader state={state}>{(d) => <LiveList events={d.live} />}</Loader>
    </Card>
  )
}
