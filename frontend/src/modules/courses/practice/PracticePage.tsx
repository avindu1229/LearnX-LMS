import { ListChecks } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { practiceApi, type PracticeSet } from '../api/practiceApi'
import type { Difficulty, Lang } from '../api/sharedTypes'
import { SummaryBox } from '../materials/SummaryBox'
import { HistoryCard } from './HistoryCard'
import { NewPracticeCard } from './NewPracticeCard'
import type { PracticeOptions } from './practiceOptions'
import { PracticeRunner } from './PracticeRunner'

/** AI practice questions and topic summaries. The server keeps the answers and marks them. */
export function PracticePage() {
  const [params] = useSearchParams()
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(Number(params.get('course')) || 0)
  const cid = courseId || courses.data?.[0]?.id || 0
  const topics = useApi(() => (cid ? coursesApi.topics(cid) : Promise.resolve([])), [cid])
  const [topicId, setTopicId] = useState(Number(params.get('topic')) || 0)
  const tid = topicId || topics.data?.[0]?.id || 0
  const [opts, setOpts] = useState<PracticeOptions>({
    questionType: 'MCQ',
    difficulty: 'EASY' as Difficulty,
    count: 5,
    language: 'EN' as Lang,
  })
  const [set, setSet] = useState<PracticeSet | null>(null)
  const [busy, setBusy] = useState(false)
  const history = useApi(() => practiceApi.practiceList(), [set?.id])

  const generate = async () => {
    setBusy(true)
    try {
      setSet(await practiceApi.createPractice({ courseId: cid, topicId: tid, ...opts }))
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Practice"
        subtitle="AI writes practice questions from your course materials. Answer them and get instant feedback."
        actions={
          cid ? (
            <Link className="btn btn-secondary" to={`/courses/${cid}`}>
              Back to my learning path
            </Link>
          ) : null
        }
      />
      {courses.data && courses.data.length === 0 ? (
        <Card>
          <EmptyState title="Join a course first" icon={ListChecks} />
        </Card>
      ) : (
        <div className="stack">
          <NewPracticeCard
            courseId={cid}
            setCourseId={setCourseId}
            setTopicId={setTopicId}
            courses={courses}
            topicId={tid}
            topics={topics}
            options={opts}
            setOptions={setOpts}
            busy={busy}
            generate={generate}
          />
          {set ? <PracticeRunner key={set.id} set={set} onDone={() => history.reload()} /> : null}
          {cid && tid ? <SummaryBox courseId={cid} topicId={tid} defaultLang={opts.language} /> : null}
          <HistoryCard history={history} setSet={setSet} />
        </div>
      )}
    </>
  )
}
