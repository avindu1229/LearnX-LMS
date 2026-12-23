import { Video } from 'lucide-react'
import { Card } from '../../../components/Card'
import { useApi } from '../../../lib/useApi'
import { liveClassesApi } from '../api/liveClassesApi'
import { LiveClassRow } from './LiveClassRow'

/** The next live classes of a student: of one course, or of all courses. Shows nothing when there are none. */
export function LiveClassesCard({ courseId }: { courseId?: number }) {
  const state = useApi(
    () => (courseId ? liveClassesApi.ofCourse(courseId) : liveClassesApi.mine()),
    [courseId],
  )
  if (!state.data?.length) return null
  return (
    <Card title="Live classes" icon={Video} className="live-classes">
      <ul className="list">
        {state.data.map((live) => (
          <LiveClassRow key={live.id} live={live} showCourse={!courseId} />
        ))}
      </ul>
    </Card>
  )
}
