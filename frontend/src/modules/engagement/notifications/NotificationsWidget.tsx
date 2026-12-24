import { Bell } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { useApi } from '../../../lib/useApi'
import { notificationsApi } from '../api/notificationsApi'
import { NotificationList } from './NotificationList'

/** Dashboard card: the newest notifications. */
export function NotificationsWidget() {
  const state = useApi(() => notificationsApi.notifications(), [])
  const markRead = async (id: number) => {
    await notificationsApi.markRead(id)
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
