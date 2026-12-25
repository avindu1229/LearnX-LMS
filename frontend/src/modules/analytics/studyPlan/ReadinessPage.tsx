import { Gauge } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { useApi } from '../../../lib/useApi'
import { studyPlanApi, type UpcomingExam } from '../api/studyPlanApi'
import { SmallNote } from '../shared/SmallNote'
import { TopicList } from '../shared/TopicList'
import { ReadinessHero } from './ReadinessHero'
import { ReadinessScoreCard } from './ReadinessScoreCard'
import { ReadinessTodoCard } from './ReadinessTodoCard'

/** Student: how prepared they are for an upcoming exam (transparent formula, not a grade). */
export function ReadinessPage() {
  const exams = useApi(studyPlanApi.upcomingExams, [])
  return (
    <Loader state={exams}>
      {(list) =>
        list.length > 0 ? (
          <ExamReadiness exams={list} />
        ) : (
          <>
            <PageHeader title="Exam readiness" />
            <Card>
              <EmptyState title="No upcoming exams" icon={Gauge}>
                When an exam is scheduled in your courses, your readiness appears here.
              </EmptyState>
            </Card>
          </>
        )
      }
    </Loader>
  )
}

/** The readiness for one exam. The next exam is shown first. */
function ExamReadiness({ exams }: { exams: UpcomingExam[] }) {
  const [examId, setExamId] = useState(exams[0].id)
  const state = useApi(() => studyPlanApi.readiness(examId), [examId])
  return (
    <Loader state={state}>
      {(readiness) => (
        <>
          <ReadinessHero readiness={readiness} exams={exams} choose={setExamId} />
          <div className="m4-split even">
            <ReadinessScoreCard readiness={readiness} />
            <ReadinessTodoCard advice={readiness.advice} />
          </div>
          <Card title="Topics in this exam">
            {readiness.topics.length === 0 ? (
              <p className="muted">No results yet on the topics of this exam.</p>
            ) : (
              <TopicList topics={readiness.topics} />
            )}
          </Card>
          <SmallNote>{readiness.note}</SmallNote>
        </>
      )}
    </Loader>
  )
}
