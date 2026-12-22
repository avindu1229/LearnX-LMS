import type { Dispatch, SetStateAction } from 'react'
import { Modal } from '../../../components/Modal'
import type { ApiState } from '../../../lib/useApi'
import type { Paged } from '../../courses/api/sharedTypes'
import type { Announcement } from '../api/announcementsApi'
import { AnnouncementForm } from './AnnouncementForm'

/** The window for a new or changed announcement. */
export function AnnouncementModal({
  editing,
  setEditing,
  state,
}: {
  editing: Announcement | 'new' | null
  setEditing: Dispatch<SetStateAction<Announcement | 'new' | null>>
  state: ApiState<Paged<Announcement>>
}) {
  return (
    <Modal
      open={editing !== null}
      title={editing === 'new' ? 'New announcement' : 'Edit announcement'}
      onClose={() => setEditing(null)}
    >
      {editing !== null ? (
        <AnnouncementForm
          initial={editing === 'new' ? undefined : editing}
          onSaved={() => {
            setEditing(null)
            state.reload()
          }}
        />
      ) : null}
    </Modal>
  )
}
