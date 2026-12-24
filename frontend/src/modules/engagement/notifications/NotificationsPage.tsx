import { CheckCheck, Settings } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { Pagination } from '../../../components/Pagination'
import { useApi } from '../../../lib/useApi'
import { categoryLabel, notificationsApi } from '../api/notificationsApi'
import { NotificationList } from './NotificationList'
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
        <div className="row" style={{ alignItems: 'end', marginBottom: '1rem' }}>
          <SelectField
            label="Show"
            value={category}
            onChange={(e) => {
              setPage(1)
              setCategory(e.target.value)
            }}
          >
            <option value="">All kinds</option>
            {Object.entries(categoryLabel).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </SelectField>
          <label className="row">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => {
                setPage(1)
                setUnreadOnly(e.target.checked)
              }}
            />{' '}
            Unread only
          </label>
        </div>
        <Loader state={state}>
          {(data) => (
            <>
              <NotificationList items={data.items} onRead={markRead} onDelete={remove} />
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
