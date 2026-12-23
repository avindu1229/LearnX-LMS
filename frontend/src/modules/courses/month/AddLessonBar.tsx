import { Plus } from 'lucide-react'
import { type ItemType, lessonLook } from './lessonLook'

/** What the lecturer can add, in a few words. */
const hints: Record<ItemType, string> = {
  TUTE: 'A file, a note or a link',
  PAPER: 'Questions to practise',
  RECORDING: 'The link of a video',
  LIVE: 'Date, time and Zoom link',
}

/** Four big buttons for the lecturer: add a tute, a paper, a recording or a live class. */
export function AddLessonBar({ types, onAdd }: { types: ItemType[]; onAdd: (type: ItemType) => void }) {
  return (
    <div className="add-lesson-bar">
      {types.map((type) => {
        const { name, icon: Icon, tone } = lessonLook[type]
        return (
          <button key={type} className={`add-lesson ${tone}`} onClick={() => onAdd(type)}>
            <span>
              <Icon size={20} />
            </span>
            <strong>Add {name.toLowerCase()}</strong>
            <small>{hints[type]}</small>
            <Plus size={18} />
          </button>
        )
      })}
    </div>
  )
}
