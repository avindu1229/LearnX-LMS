import { Video } from 'lucide-react'
import { Card } from '../../../components/Card'
import { useApi } from '../../../lib/useApi'
import { liveClassesApi } from '../api/liveClassesApi'
import { LiveClassRow } from './LiveClassRow'

/** The next live classes of a student, from all courses. Shows nothing when there are none. */
export function LiveClassesCard() {
  const state = useApi(liveClassesApi.mine, [])
  if (!state.data?.length) return null
  return (
    <Card title="Live classes" icon={Video} className="live-classes">
      <ul className="list">
        {state.data.map((live) => (
          <LiveClassRow key={live.id} live={live} showCourse />
        ))}
      </ul>
    </Card>
  )
}
