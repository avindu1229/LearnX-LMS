import { Bell, Check, CheckCheck, Settings, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Modal } from '../../components/Modal'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  Pagination,
  SelectField,
} from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { notify } from '../../lib/notify'
import { errorMessage, useApi } from '../../lib/useApi'
import {
  categoryLabel,
  engagementApi,
  type Notification,
  type NotificationCategory,
  type Preference,
} from './api'

function NotificationList({
  items,
  onRead,
  onDelete,
}: {
  items: Notification[]
  onRead: (id: number) => void
  onDelete?: (id: number) => void
}) {
  if (items.length === 0) return <EmptyState title="You're all caught up" icon={CheckCheck} />
  return (
    <ul className="list">
      {items.map((n) => (
        <li key={n.id} className={n.isRead ? undefined : 'unread'}>
          <div className="list-main">
            <span className="row">
              <Badge
                value={n.category === 'SECURITY' ? 'REJECTED' : n.isRead ? 'CLOSED' : 'SCHEDULED'}
                label={categoryLabel[n.category] ?? n.category}
              />
              <strong>{n.title}</strong>
            </span>
            <p className="muted">{n.message}</p>
            <small className="muted">{formatDateTime(n.createdAt)}</small>
          </div>
          <div className="page-actions">
            {n.link ? (
              <Link to={n.link} onClick={() => !n.isRead && onRead(n.id)}>
                Open
              </Link>
            ) : null}
            {n.isRead ? null : (
              <Button variant="ghost" className="btn-sm" title="Mark as read" onClick={() => onRead(n.id)}>
                <Check size={14} />
                Read
              </Button>
            )}
            {onDelete ? (
              <Button
                variant="ghost"
                className="btn-sm"
                title="Delete"
                aria-label="Delete"
                onClick={() => onDelete(n.id)}
              >
                <Trash2 size={14} />
              </Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Turn each kind of notification on or off. Security messages are always on. */
function PreferencesForm({ onDone }: { onDone: () => void }) {
  const state = useApi(engagementApi.preferences, [])
  const [busy, setBusy] = useState(false)
  const toggle = (rows: Preference[], c: NotificationCategory, key: 'inAppEnabled' | 'emailEnabled') =>
    state.setData(rows.map((r) => (r.category === c && !r.locked ? { ...r, [key]: !r[key] } : r)))
  const save = async (rows: Preference[]) => {
    setBusy(true)
    try {
      await engagementApi.savePreferences(rows)
      notify.success('Preferences saved')
      onDone()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Loader state={state}>
      {(rows) => (
        <div className="stack">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kind</th>
                  <th>In LearnX</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.category}>
                    <td>
                      {categoryLabel[r.category]}
                      {r.locked ? <small className="muted"> (always on)</small> : null}
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`${categoryLabel[r.category]} in LearnX`}
                        checked={r.inAppEnabled}
                        disabled={r.locked}
                        onChange={() => toggle(rows, r.category, 'inAppEnabled')}
                      />
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`${categoryLabel[r.category]} by email`}
                        checked={r.emailEnabled}
                        disabled={r.locked}
                        onChange={() => toggle(rows, r.category, 'emailEnabled')}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button loading={busy} onClick={() => save(rows)}>
            Save
          </Button>
        </div>
      )}
    </Loader>
  )
}

export function NotificationsPage() {
  const [category, setCategory] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [prefs, setPrefs] = useState(false)
  const state = useApi(
    () => engagementApi.notifications({ category: category || undefined, unreadOnly, page }),
    [category, unreadOnly, page],
  )
  const markRead = async (id: number) => {
    await engagementApi.markRead(id)
    state.reload()
  }
  const markAll = async () => {
    await engagementApi.markAllRead(category || undefined)
    state.reload()
  }
  const remove = async (id: number) => {
    await engagementApi.deleteNotification(id)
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

export function NotificationsWidget() {
  const state = useApi(() => engagementApi.notifications(), [])
  const markRead = async (id: number) => {
    await engagementApi.markRead(id)
    state.reload()
  }
  return (
    <Card title="Notifications" icon={Bell} actions={<Link to="/notifications">See all</Link>}>
      <Loader state={state}>
        {(data) => <NotificationList items={data.items.slice(0, 4)} onRead={markRead} />}
      </Loader>
    </Card>
  )
}
