import { useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import type { LessonsData } from '../api/monthsApi'
import { thisMonth } from '../classes/classLook'
import { usePlace } from '../classes/usePlace'
import { AddLessonBar } from './AddLessonBar'
import { LessonButtons } from './LessonButtons'
import { LessonFilter, type LessonFilterValue } from './LessonFilter'
import { LessonList } from './LessonList'
import { type ItemType, type LessonItem, lessonItems, toDateInput } from './lessonLook'
import { LessonWindow, type OpenForm } from './LessonWindow'
import { TopicList } from './TopicList'
import { useLessonActions } from './useLessonActions'

/** The lessons of one month, in the order of their dates. The lecturer adds and changes them, a student opens them. */
export function LessonsView({ data, onChange }: { data: LessonsData; onChange: () => void }) {
  const student = useCurrentUser().role === 'student'
  const { openMaterial } = usePlace()
  const [filter, setFilter] = useState<LessonFilterValue>('ALL')
  const [form, setForm] = useState<OpenForm | null>(null)
  const actions = useLessonActions(data.course.id, onChange)
  const all = lessonItems(data)
  const shown = all.filter((item) => filter === 'ALL' || item.type === filter)
  // A live class must be in the future, so a past month cannot get one.
  const past = data.month !== null && data.month.period < thisMonth()
  const types: ItemType[] = past ? ['RECORDING', 'TUTE', 'PAPER'] : ['LIVE', 'RECORDING', 'TUTE', 'PAPER']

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
  return (
    <>
      {data.isOwner ? (
        <AddLessonBar
          types={types}
          onAdd={(type) => setForm(type === 'LIVE' ? { show: 'live' } : { show: 'add', type })}
        />
      ) : null}
      <LessonFilter items={all} value={filter} onChange={setFilter} />
      <LessonList
        items={shown}
        locked={!data.isOpen}
        onOpen={openMaterial}
        buttons={data.isOwner ? buttons : undefined}
      />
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
    </>
  )
}
