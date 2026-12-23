import { Pencil, Plus, Trash2, Video } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type LiveClass, liveClassesApi } from '../api/liveClassesApi'
import { LiveClassForm } from './LiveClassForm'
import { LiveClassRow } from './LiveClassRow'

/** The live classes of a course, for its lecturer. An admin can only look. */
export function LiveClassesTab({ courseId, manage }: { courseId: number; manage: boolean }) {
  const state = useApi(() => liveClassesApi.ofCourse(courseId), [courseId])
  // The open window: a new class, a class to change, or nothing.
  const [form, setForm] = useState<LiveClass | 'new' | null>(null)
  const remove = async (live: LiveClass) => {
    if (!window.confirm(`Delete the live class "${live.title}"?`)) return
    try {
      await liveClassesApi.remove(live.id)
      state.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const buttons = (live: LiveClass) => (
    <>
      <button className="icon-btn" aria-label={`Change ${live.title}`} onClick={() => setForm(live)}>
        <Pencil size={15} />
      </button>
      <button className="icon-btn" aria-label={`Delete ${live.title}`} onClick={() => remove(live)}>
        <Trash2 size={15} />
      </button>
    </>
  )
  const addButton = (
    <Button onClick={() => setForm('new')}>
      <Plus size={16} /> Add live class
    </Button>
  )
  return (
    <Card title="Next live classes" icon={Video} actions={manage ? addButton : null}>
      <Loader state={state}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState title="No live classes planned" icon={Video}>
              After a class, add its recording to the topic under Topics & materials.
            </EmptyState>
          ) : (
            <ul className="list">
              {list.map((live) => (
                <LiveClassRow key={live.id} live={live} buttons={manage ? buttons(live) : null} />
              ))}
            </ul>
          )
        }
      </Loader>
      <Modal
        open={form !== null}
        title={form === 'new' ? 'New live class' : 'Change live class'}
        onClose={() => setForm(null)}
      >
        <LiveClassForm
          courseId={courseId}
          live={form === 'new' || !form ? undefined : form}
          onSaved={() => {
            setForm(null)
            state.reload()
          }}
        />
      </Modal>
    </Card>
  )
}
