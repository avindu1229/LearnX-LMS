import { Megaphone, Pencil, Trash2 } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { StaggerItem } from '../../../components/motion/Stagger'
import { formatDate, formatDateTime } from '../../../lib/format'
import type { Announcement } from '../api/announcementsApi'

/** One announcement, with edit and delete for its author. */
export function AnnouncementCard({
  announcement,
  setEditing,
  remove,
}: {
  announcement: Announcement
  setEditing: Dispatch<SetStateAction<Announcement | 'new' | null>>
  remove: (a: Announcement) => Promise<void>
}) {
  return (
    <StaggerItem>
      <Card
        title={
          <>
            {announcement.title}{' '}
            {announcement.priority !== 'NORMAL' ? <Badge value={announcement.priority} /> : null}
          </>
        }
        icon={Megaphone}
        actions={
          announcement.canEdit ? (
            <span className="row">
              <Button variant="ghost" className="btn-sm" onClick={() => setEditing(announcement)}>
                <Pencil size={14} />
                Edit
              </Button>
              <Button variant="ghost" className="btn-sm" onClick={() => remove(announcement)}>
                <Trash2 size={14} />
                Delete
              </Button>
            </span>
          ) : null
        }
      >
        <p style={{ whiteSpace: 'pre-wrap', marginTop: 0 }}>{announcement.content}</p>
        <small className="muted">
          {announcement.courseTitle ?? 'Everyone'} · {announcement.author.fullName} ·{' '}
          {formatDateTime(announcement.publishedAt)}
          {announcement.expiresAt ? ` · until ${formatDate(announcement.expiresAt)}` : ''}
        </small>
      </Card>
    </StaggerItem>
  )
}
