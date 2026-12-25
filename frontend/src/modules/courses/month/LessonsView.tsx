import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import type { Topic } from '../api/coursesApi'
import type { LessonsData } from '../api/monthsApi'
import { usePlace } from '../classes/usePlace'
import { LessonButtons } from './LessonButtons'
import { LessonFilter, type LessonFilterValue } from './LessonFilter'
import { changeForm, recordingForm } from './lessonForms'
import { LessonList } from './LessonList'
import { inTopic, type LessonItem, lessonItems } from './lessonLook'
import { LessonWindow, type OpenForm } from './LessonWindow'
import { TopicHead } from './TopicHead'
import { TopicLessons } from './TopicLessons'
import { TopicNav } from './TopicNav'
import { useLessonActions } from './useLessonActions'

/** The topics of a month on the left. On the right all lessons by date, or everything in the chosen topic. */
export function LessonsView({ data, onChange }: { data: LessonsData; onChange: () => void }) {
  const student = useCurrentUser().role === 'student'
  const { openMaterial, topicId, chooseTopic } = usePlace()
  const [filter, setFilter] = useState<LessonFilterValue>('ALL')
  const [form, setForm] = useState<OpenForm | null>(null)
  const actions = useLessonActions(data.course.id, onChange)
  const all = lessonItems(data)
  const shown = all.filter((item) => filter === 'ALL' || item.type === filter)

  // The chosen topic. Without one, the page shows all lessons by date.
  const topic = data.topics.find((item) => item.id === topicId)

  const buttons = (item: LessonItem) => (
    <LessonButtons
      item={item}
      onPublish={() => item.type !== 'LIVE' && actions.publish(item.material)}
      onRemove={() => actions.remove(item)}
      onEdit={() => setForm(changeForm(item))}
      onAddRecording={() => setForm(recordingForm(item))}
    />
  )
  const tools = {
    onEdit: (item: Topic) => setForm({ show: 'topic', topic: item }),
    onRemove: actions.removeTopic,
    onSwap: actions.swapTopics,
  }
  const list = { locked: !data.isOpen, onOpen: openMaterial, buttons: data.isOwner ? buttons : undefined }
  return (
    <div className="month-layout">
      <TopicNav
        data={data}
        student={student}
        chosen={topic?.id}
        onChoose={chooseTopic}
        onAdd={data.isOwner ? () => setForm({ show: 'topic' }) : undefined}
      />
      <section className="card month-lessons">
        <div className="lessons-top">
          {topic ? (
            <TopicHead
              topic={topic}
              topics={data.topics}
              tools={data.isOwner ? tools : undefined}
              study={student && data.isOpen}
            />
          ) : (
            <h2>All lessons</h2>
          )}
          {data.isOwner ? (
            <Button onClick={() => setForm({ show: 'add', topicId: topic?.id })}>
              <Plus size={16} /> Add lesson
            </Button>
          ) : null}
        </div>
        {topic ? (
          <TopicLessons items={all.filter((item) => inTopic(item, topic.id))} {...list} />
        ) : (
          <>
            {all.length > 4 ? <LessonFilter items={all} value={filter} onChange={setFilter} /> : null}
            <LessonList items={shown} {...list} />
          </>
        )}
      </section>
      {form ? (
        <LessonWindow
          data={data}
          form={form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            onChange()
          }}
        />
      ) : null}
    </div>
  )
}
