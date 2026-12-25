import { HeartHandshake } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import type { ApiState } from '../../../lib/useApi'
import type { ClassStudent } from '../api/classApi'
import { StudentButton } from './StudentButton'

/** The students who need help first: they have a weak topic. The server sends the weakest first. */
export function AttentionCard({ students, cid }: { students: ApiState<ClassStudent[]>; cid: number }) {
  const navigate = useNavigate()
  return (
    <Card title="Students to help first" icon={HeartHandshake}>
      <Loader state={students}>
        {(list) => {
          const weak = list.filter((s) => s.weakTopics > 0).slice(0, 5)
          if (weak.length === 0) return <EmptyState title="No student has a weak topic" />
          return (
            <div className="people">
              {weak.map((s) => (
                <StudentButton
                  key={s.studentId}
                  student={s}
                  onClick={() => navigate(`/lecturer/student-insights?course=${cid}&student=${s.studentId}`)}
                />
              ))}
            </div>
          )
        }}
      </Loader>
    </Card>
  )
}
