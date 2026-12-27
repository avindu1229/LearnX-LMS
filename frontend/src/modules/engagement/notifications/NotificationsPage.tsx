import { CheckCheck, Settings } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { notificationsApi } from '../api/notificationsApi'
import { NotificationDays } from './NotificationDays'
import { NotificationFilters } from './NotificationFilters'
import { PreferencesForm } from './PreferencesForm'

/** All my notifications, with filters and settings. */
export function NotificationsPage() {
  const [category, setCategory] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [prefs, setPrefs] = useState(false)
  const state = useApi(
    () => notificationsApi.notifications({ category: category || undefined, unreadOnly, page }),
    [category, unreadOnly, page],
  )
  const markRead = async (id: number) => {
    await notificationsApi.markRead(id)
    state.reload()
  }
  const markAll = async () => {
    await notificationsApi.markAllRead(category || undefined)
    state.reload()
  }
  const remove = async (id: number) => {
    await notificationsApi.deleteNotification(id)
    state.reload()
  }
  return (
    <>
      <PageHeader
        title="Notifications"
        actions={
          <span className="row">
            <Button variant="secondary" onClick={markAll}>
              <CheckCheck size={16} />
              Mark all as read
            </Button>
            <Button variant="ghost" onClick={() => setPrefs(true)}>
              <Settings size={16} />
              Settings
            </Button>
          </span>
        }
      />
      <Card>
        <NotificationFilters
          unreadOnly={unreadOnly}
          setUnreadOnly={(on) => {
            setPage(1)
            setUnreadOnly(on)
          }}
          category={category}
          setCategory={(kind) => {
            setPage(1)
            setCategory(kind)
          }}
        />
        <Loader state={state}>
          {(data) => (
            <>
              <NotificationDays items={data.items} onRead={markRead} onDelete={remove} />
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </>
          )}
        </Loader>
      </Card>
      <Modal open={prefs} title="Notification settings" onClose={() => setPrefs(false)}>
        {prefs ? <PreferencesForm onDone={() => setPrefs(false)} /> : null}
      </Modal>
    </>
  )
}
