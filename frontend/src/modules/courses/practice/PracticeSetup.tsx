import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { plural } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { learningPathApi } from '../api/learningPathApi'
import { practiceApi, type PracticeSet } from '../api/practiceApi'
import { SummaryBox } from '../materials/SummaryBox'
import { firstOptions } from './practiceOptions'
import { PracticeOptionsRow } from './PracticeOptionsRow'
import { TopicPicker } from './TopicPicker'

/** Start a new practice: 1. choose the topic, 2. choose the questions. */
export function PracticeSetup({
  courseId,
  topicId,
  onTopic,
  onStart,
}: {
  courseId: number
  topicId: number
  onTopic: (topicId: number) => void
  onStart: (set: PracticeSet) => void
}) {
  const data = useApi(
    () => Promise.all([coursesApi.topics(courseId), learningPathApi.path(courseId)]),
    [courseId],
  )
  const [options, setOptions] = useState(firstOptions)
  const [busy, setBusy] = useState(false)
  // Until the student clicks a topic, the first open topic with materials is chosen.
  const [topics = [], path = []] = data.data ?? []
  const isOpen = (id: number) => topics.some((topic) => topic.id === id && topic.isOpen)
  const chosen = topicId || path.find((stop) => stop.materialCount > 0 && isOpen(stop.topicId))?.topicId || 0

  const start = async () => {
    setBusy(true)
    try {
      onStart(await practiceApi.createPractice({ courseId, topicId: chosen, ...options }))
    } catch (e) {
      notify.error(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <Card title="1. Choose a topic">
        <Loader state={data}>
          {([topics, path]) => <TopicPicker topics={topics} path={path} chosen={chosen} onChoose={onTopic} />}
        </Loader>
      </Card>
      <Card title="2. Choose your questions">
        <PracticeOptionsRow options={options} setOptions={setOptions} />
        <Button
          variant="ai"
          className="btn-block btn-start"
          loading={busy}
          disabled={!chosen}
          onClick={start}
        >
          {busy ? null : <Sparkles size={18} />}
          {busy ? 'The AI is writing your questions…' : `Start ${plural(options.count, 'question')}`}
        </Button>
      </Card>
      {chosen ? (
        <SummaryBox key={chosen} courseId={courseId} topicId={chosen} defaultLang={options.language} />
      ) : null}
    </div>
  )
}
