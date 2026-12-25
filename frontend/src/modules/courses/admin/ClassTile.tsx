import { X } from 'lucide-react'
import { plural } from '../../../lib/format'
import type { CoursePackage } from '../api/packagesApi'
import { classLook } from '../classes/classLook'

/** One class of a lecturer, with its colour and what is inside. Only an empty class can be removed. */
export function ClassTile({ item, onRemove }: { item: CoursePackage; onRemove: () => void }) {
  const { icon: Icon, color } = classLook[item.kind]
  return (
    <div className="class-tile" style={{ '--tone': color } as React.CSSProperties}>
      <span className="class-tile-icon">
        <Icon size={18} />
      </span>
      <span className="class-tile-text">
        <strong>{item.name}</strong>
        <small>
          {item.monthCount === 0
            ? 'Nothing inside yet'
            : `${plural(item.monthCount, 'month')} · ${plural(item.topicCount, 'topic')}`}
        </small>
      </span>
      {item.topicCount === 0 ? (
        <button
          className="class-tile-remove"
          aria-label={`Remove ${item.name}`}
          title="Remove class"
          onClick={onRemove}
        >
          <X size={14} />
        </button>
      ) : null}
    </div>
  )
}
