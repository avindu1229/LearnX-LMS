import { Pencil, Trash2, Video } from 'lucide-react'
import { Button } from '../../../components/Button'
import { MoreMenu } from '../../../components/MoreMenu'
import type { LessonItem } from './lessonLook'

/** What LessonButtons needs. */
type LessonButtonsProps = {
  item: LessonItem
  onPublish: () => void
  onEdit: () => void
  onRemove: () => void
  /** After a live class: add its recording. */
  onAddRecording: () => void
}

/** The lecturer's buttons on one lesson: the next thing to do, and a small menu for the rest. */
export function LessonButtons({ item, onPublish, onEdit, onRemove, onAddRecording }: LessonButtonsProps) {
  const title = item.type === 'LIVE' ? item.live.title : item.material.title
  return (
    <span className="lesson-tools">
      {item.type !== 'LIVE' && item.material.status === 'DRAFT' ? (
        <Button className="btn-sm" onClick={onPublish}>
          Publish
        </Button>
      ) : null}
      {item.type === 'LIVE' && item.live.isOver ? (
        <Button className="btn-sm" variant="secondary" onClick={onAddRecording}>
          <Video size={14} /> Add recording
        </Button>
      ) : null}
      <MoreMenu
        name={title}
        actions={[
          { label: 'Change', icon: Pencil, onClick: onEdit },
          { label: 'Remove', icon: Trash2, onClick: onRemove },
        ]}
      />
    </span>
  )
}
