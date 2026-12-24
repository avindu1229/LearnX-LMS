import { ChartColumn } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { useCoursePick } from '../../assessment/shared/useCoursePick'
import { classApi } from '../api/classApi'
import { ClassNumbers } from './ClassNumbers'
import { ClassTopicsCard } from './ClassTopicsCard'
import { QuestionQualityCard } from './QuestionQualityCard'

/** For the lecturer: how the class is doing. */
export function LecturerInsightsPage() {
  const { courses, cid, picker } = useCoursePick()
  const overview = useApi(() => (cid ? classApi.classOverview(cid) : Promise.resolve(null)), [cid])
  const topics = useApi(() => (cid ? classApi.classTopics(cid) : Promise.resolve([])), [cid])
  const questions = useApi(() => (cid ? classApi.questionStats(cid) : Promise.resolve([])), [cid])
  return (
    <>
      <PageHeader
        title="Class analytics"
        subtitle="From released results of students active in the course. Topic scores are learning indicators."
      />
      {courses.data?.length === 0 ? (
        <Card>
          <EmptyState title="No courses yet" icon={ChartColumn} />
        </Card>
      ) : (
        <div className="stack">
          <Card>{picker}</Card>
          <Loader state={overview}>{(o) => (!o ? null : <ClassNumbers overview={o} />)}</Loader>
          <div className="grid-2">
            <ClassTopicsCard topics={topics} />
            <QuestionQualityCard questions={questions} />
          </div>
        </div>
      )}
    </>
  )
}
