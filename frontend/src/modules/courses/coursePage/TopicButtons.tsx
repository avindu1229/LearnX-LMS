import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'

/** What TopicButtons needs. */
type TopicButtonsProps = {
  first: boolean
  last: boolean
  onMove: (direction: -1 | 1) => void
  onRename: () => void
  onDelete: () => void
}

/** Move, change or delete a topic. */
export function TopicButtons({ first, last, onMove, onRename, onDelete }: TopicButtonsProps) {
  const buttons = [
    { label: 'Move up', icon: ArrowUp, onClick: () => onMove(-1), off: first },
    { label: 'Move down', icon: ArrowDown, onClick: () => onMove(1), off: last },
    { label: 'Change topic', icon: Pencil, onClick: onRename },
    { label: 'Delete topic', icon: Trash2, onClick: onDelete },
  ]
  return (
    <span className="topic-tools">
      {buttons.map(({ label, icon: Icon, onClick, off }) => (
        <button
          key={label}
          className="icon-btn"
          title={label}
          aria-label={label}
          disabled={off}
          onClick={onClick}
        >
          <Icon size={16} />
        </button>
      ))}
    </span>
  )
}
