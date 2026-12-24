import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { type CourseSummary, coursesApi } from '../api/coursesApi'
import { practiceApi, type PracticeSet } from '../api/practiceApi'
import { CourseChoices } from '../shared/CourseChoices'
import { JoinCourseFirst } from '../shared/JoinCourseFirst'
import { StudyBanner } from '../shared/StudyBanner'
import { HistoryCard } from './HistoryCard'
import { PracticeRunner } from './PracticeRunner'
import { PracticeSetup } from './PracticeSetup'

/** AI practice: choose a topic, answer the questions one by one, then see your score. */
export function PracticePage() {
  const courses = useApi(coursesApi.mine, [])
  return (
    <div className="stack">
      <Loader state={courses}>
        {(list) => (list.length === 0 ? <JoinCourseFirst /> : <Practice courses={list} />)}
      </Loader>
    </div>
  )
}

/** Shows the open practice, or the page to start a new one. */
function Practice({ courses }: { courses: CourseSummary[] }) {
  const [params] = useSearchParams()
  const [courseId, setCourseId] = useState(Number(params.get('course')) || courses[0].id)
  const [topicId, setTopicId] = useState(Number(params.get('topic')) || 0)
  const [set, setSet] = useState<PracticeSet | null>(null)
  const history = useApi(() => practiceApi.practiceList(courseId), [courseId, set?.id ?? 0])

  /** Another course has other topics, so the topic is empty again. */
  const changeCourse = (id: number) => {
    setCourseId(id)
    setTopicId(0)
  }

  /** Back to the first page, with the same topic still chosen. */
  const close = (practice: PracticeSet) => {
    setTopicId(practice.topicId)
    setSet(null)
  }

  if (set) return <PracticeRunner key={set.id} set={set} onClose={() => close(set)} />
  return (
    <>
      <StudyBanner
        ai
        art="target"
        title="Practice"
        subtitle="AI writes questions from your course materials. Score 80% or more to win the third star."
        actions={
          <Link className="btn btn-secondary" to={`/courses/${courseId}`}>
            Back to my learning path
          </Link>
        }
      />
      <CourseChoices courses={courses} value={courseId} onChange={changeCourse} />
      <div className="practice-page">
        <PracticeSetup
          key={courseId}
          courseId={courseId}
          topicId={topicId}
          onTopic={setTopicId}
          onStart={setSet}
        />
        <HistoryCard history={history} onOpen={setSet} />
      </div>
    </>
  )
}
