import { Megaphone, Plus } from 'lucide-react'
import { type Dispatch, type SetStateAction, useState } from 'react'
import { useCurrentUser } from '../../../app/AuthContext'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Stagger } from '../../../components/motion/Stagger'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type Announcement, announcementsApi } from '../api/announcementsApi'
import { AnnouncementCard } from './AnnouncementCard'
import { AnnouncementModal } from './AnnouncementModal'
import { CourseFilter } from './CourseFilter'

/** News from lecturers and admins. */
export function AnnouncementsPage() {
  const user = useCurrentUser()
  const [page, setPage] = useState(1)
  const [courseId, setCourseId] = useState(0)
  const state = useApi(() => announcementsApi.announcements(page, courseId), [page, courseId])
  const [editing, setEditing] = useState<Announcement | 'new' | null>(null)
  const canPost = user.role !== 'student'
  const remove = async (a: Announcement) => {
    if (!window.confirm(`Delete "${a.title}"?`)) return
    try {
      await announcementsApi.deleteAnnouncement(a.id)
      notify.success('Deleted')
      state.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <>
      <AnnouncementsHeader canPost={canPost} setEditing={setEditing} />
      <CourseFilter
        value={courseId}
        onChange={(id) => {
          setPage(1)
          setCourseId(id)
        }}
      />
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <Card>
              <EmptyState title="No announcements yet" icon={Megaphone} />
            </Card>
          ) : (
            <Stagger className="stack">
              {data.items.map((a) => (
                <AnnouncementCard key={a.id} announcement={a} setEditing={setEditing} remove={remove} />
              ))}
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </Stagger>
          )
        }
      </Loader>
      <AnnouncementModal editing={editing} setEditing={setEditing} state={state} />
    </>
  )
}

/** The page title, with a button to write one. */
function AnnouncementsHeader({
  canPost,
  setEditing,
}: {
  canPost: boolean
  setEditing: Dispatch<SetStateAction<Announcement | 'new' | null>>
}) {
  return (
    <PageHeader
      title="Announcements"
      subtitle={
        canPost
          ? 'Post news to the students of your courses. They get a notification.'
          : 'News from your lecturers and the LearnX team.'
      }
      actions={
        canPost ? (
          <Button onClick={() => setEditing('new')}>
            <Plus size={16} />
            New announcement
          </Button>
        ) : null
      }
    />
  )
}
