import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '../../../components/Modal'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type CoursePackage, packagesApi } from '../api/packagesApi'
import { AddClassForm } from './AddClassForm'

/** The classes of one lecturer as small labels. The admin adds a class, or removes an empty one. */
export function LecturerClasses({ courseId }: { courseId: number }) {
  const classes = useApi(() => packagesApi.packages(courseId), [courseId])
  const [adding, setAdding] = useState(false)
  const remove = async (item: CoursePackage) => {
    if (!window.confirm(`Remove the class "${item.name}"?`)) return
    try {
      await packagesApi.remove(item.id)
      classes.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <div className="class-tags">
      {(classes.data ?? []).map((item) => (
        <span key={item.id} className="class-tag">
          {item.name}
          {item.topicCount === 0 ? (
            <button aria-label={`Remove ${item.name}`} onClick={() => remove(item)}>
              <X size={13} />
            </button>
          ) : null}
        </span>
      ))}
      <button className="chip chip-add" onClick={() => setAdding(true)}>
        <Plus size={14} /> Add class
      </button>
      <Modal open={adding} title="Add a class" onClose={() => setAdding(false)}>
        <AddClassForm
          courseId={courseId}
          onAdded={() => {
            setAdding(false)
            classes.reload()
          }}
        />
      </Modal>
    </div>
  )
}
