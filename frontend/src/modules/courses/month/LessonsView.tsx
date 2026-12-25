import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import type { LessonsData } from '../api/monthsApi'
import { usePlace } from '../classes/usePlace'
import { LessonButtons } from './LessonButtons'
import { LessonFilter, type LessonFilterValue } from './LessonFilter'
import { LessonList } from './LessonList'
import { type LessonItem, lessonItems, toDateInput } from './lessonLook'
import { LessonWindow, type OpenForm } from './LessonWindow'
import { TopicList } from './TopicList'
import { useLessonActions } from './useLessonActions'

/** The lessons of one month in the order of their dates, and the topics next to them. The lecturer can change them. */
export function LessonsView({ data, onChange }: { data: LessonsData; onChange: () => void }) {
  const student = useCurrentUser().role === 'student'
  const { openMaterial } = usePlace()
  const [filter, setFilter] = useState<LessonFilterValue>('ALL')
  const [form, setForm] = useState<OpenForm | null>(null)
  const actions = useLessonActions(data.course.id, onChange)
  const all = lessonItems(data)
  const shown = all.filter((item) => filter === 'ALL' || item.type === filter)

  const buttons = (item: LessonItem) => (
    <LessonButtons
      item={item}
      onPublish={() => item.type !== 'LIVE' && actions.publish(item.material)}
      onRemove={() => actions.remove(item)}
      onEdit={() =>
        setForm(
          item.type === 'LIVE'
            ? { show: 'live', live: item.live }
            : { show: 'edit', material: item.material },
        )
      }
      onAddRecording={() =>
        item.type === 'LIVE' &&
        setForm({ show: 'add', type: 'RECORDING', title: item.live.title, date: toDateInput(item.date) })
      }
    />
  )
  const topics = (
    <TopicList
      topics={data.topics}
      study={student && data.isOpen}
      tools={
        data.isOwner
          ? {
              onAdd: () => setForm({ show: 'topic' }),
              onEdit: (topic) => setForm({ show: 'topic', topic }),
              onRemove: actions.removeTopic,
              onSwap: actions.swapTopics,
            }
          : undefined
      }
    />
  )
  return (
    <div className="month-layout">
      <section className="card month-lessons">
        <div className="row-between">
          <h2>Lessons</h2>
          {data.isOwner ? (
            <Button onClick={() => setForm({ show: 'add' })}>
              <Plus size={16} /> Add lesson
            </Button>
          ) : null}
        </div>
        {all.length > 4 ? <LessonFilter items={all} value={filter} onChange={setFilter} /> : null}
        <LessonList
          items={shown}
          locked={!data.isOpen}
          onOpen={openMaterial}
          buttons={data.isOwner ? buttons : undefined}
        />
      </section>
      {topics}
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
