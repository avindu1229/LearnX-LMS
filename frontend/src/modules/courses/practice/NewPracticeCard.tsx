import { Sparkles } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import type { ApiState } from '../../../lib/useApi'
import type { CourseSummary, Topic } from '../api/coursesApi'
import type { PracticeOptions } from './practiceOptions'
import { PracticeOptionsRow } from './PracticeOptionsRow'

/** What NewPracticeCard needs. */
type NewPracticeCardProps = {
  courseId: number
  setCourseId: Dispatch<SetStateAction<number>>
  setTopicId: Dispatch<SetStateAction<number>>
  courses: ApiState<CourseSummary[]>
  topicId: number
  topics: ApiState<Topic[]>
  options: PracticeOptions
  setOptions: Dispatch<SetStateAction<PracticeOptions>>
  busy: boolean
  generate: () => Promise<void>
}

/** Ask the AI for new practice questions. */
export function NewPracticeCard({
  courseId,
  setCourseId,
  setTopicId,
  courses,
  topicId,
  topics,
  options,
  setOptions,
  busy,
  generate,
}: NewPracticeCardProps) {
  return (
    <Card ai title="New practice set" icon={Sparkles}>
      <PracticeOptionsRow
        courseId={courseId}
        setCourseId={setCourseId}
        setTopicId={setTopicId}
        courses={courses}
        topicId={topicId}
        topics={topics}
        options={options}
        setOptions={setOptions}
      />
      <div className="form-actions">
        <Button variant="ai" loading={busy} disabled={!topicId} onClick={generate}>
          <Sparkles size={16} /> Generate questions
        </Button>
      </div>
    </Card>
  )
}
