import { Plus } from 'lucide-react'
import { type ItemType, lessonLook } from './lessonLook'

/** The buttons of the lecturer: add a live class, a recording, a tute or a paper. */
export function AddLessonBar({ types, onAdd }: { types: ItemType[]; onAdd: (type: ItemType) => void }) {
  return (
    <div className="add-lesson-bar">
      {types.map((type) => {
        const { name, icon: Icon, tone } = lessonLook[type]
        return (
          <button key={type} className={`add-lesson ${tone}`} onClick={() => onAdd(type)}>
            <Plus size={16} /> Add {name.toLowerCase()} <Icon size={16} />
          </button>
        )
      })}
    </div>
  )
}
