import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { useApi } from '../../../lib/useApi'
import { classApi } from '../api/classApi'
import { SmallNote } from '../shared/SmallNote'
import { AttentionCard } from './AttentionCard'
import { ClassHero } from './ClassHero'
import { ClassCharts, ClassNumbers } from './ClassNumbers'
import { ClassTopicsCard } from './ClassTopicsCard'
import { NoClasses } from './NoClasses'
import { QuestionQualityCard } from './QuestionQualityCard'
import { type ClassPick, useClassPick } from './useClassPick'

/** For the lecturer: how the class is doing. */
export function LecturerInsightsPage() {
  const pick = useClassPick()
  return (
    <Loader state={pick.courses}>
      {() => (pick.cid ? <ClassAnalytics key={pick.cid} pick={pick} /> : <NoClasses />)}
    </Loader>
  )
}

/** All numbers of one class. */
function ClassAnalytics({ pick }: { pick: ClassPick }) {
  const { cid, course, picker } = pick
  const overview = useApi(() => classApi.classOverview(cid), [cid])
  const topics = useApi(() => classApi.classTopics(cid), [cid])
  const students = useApi(() => classApi.classStudents(cid), [cid])
  const questions = useApi(() => classApi.questionStats(cid), [cid])
  return (
    <Loader state={overview}>
      {(o) => (
        <>
          <ClassHero overview={o} picker={picker} />
          <ClassNumbers overview={o} struggling={course?.strugglingStudents ?? 0} />
          {o.assessedCount === 0 ? (
            <Alert kind="info">No released results yet. The charts fill in after you release an exam.</Alert>
          ) : (
            <>
              <ClassCharts overview={o} />
              <div className="m4-split">
                <ClassTopicsCard topics={topics} cid={cid} />
                <AttentionCard students={students} cid={cid} />
              </div>
              <QuestionQualityCard questions={questions} />
            </>
          )}
          <SmallNote>
            Made from released results of students who are active in the course. Topic scores are learning
            indicators, not official marks.
          </SmallNote>
        </>
      )}
    </Loader>
  )
}
