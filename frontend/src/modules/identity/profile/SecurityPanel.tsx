import { useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { formatDate, formatDateTime } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { profileApi } from '../api/profileApi'
import { DeviceList } from './DeviceList'

/** Account security: last sign-in, failed tries, and devices that are signed in. */
export function SecurityPanel() {
  const summary = useApi(profileApi.securitySummary, [])
  const sessions = useApi(profileApi.sessions, [])
  const [busy, setBusy] = useState(false)
  const others = (sessions.data ?? []).filter((s) => !s.isCurrent).length
  const signOutOthers = async () => {
    setBusy(true)
    try {
      await profileApi.signOutOthers()
      notify.success('Signed out of all other devices.')
      sessions.reload()
      summary.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid-2" style={{ marginTop: '1.25rem' }}>
      <Card title="Security summary">
        <Loader state={summary}>
          {(s) => (
            <dl className="details">
              <dt>Previous sign-in</dt>
              <dd>
                {s.lastSignInAt
                  ? `${formatDateTime(s.lastSignInAt)}${s.lastSignInIp ? ` from ${s.lastSignInIp}` : ''}`
                  : 'This is your first sign-in'}
              </dd>
              <dt>Failed tries since then</dt>
              <dd>
                {s.failedSinceLastSignIn > 0 ? (
                  <Badge value="WARNING" label={`${s.failedSinceLastSignIn} failed`} />
                ) : (
                  'None'
                )}
              </dd>
              <dt>Signed-in devices</dt>
              <dd>{s.activeSessions}</dd>
              <dt>Password last changed</dt>
              <dd>{s.passwordChangedAt ? formatDate(s.passwordChangedAt) : 'Never changed'}</dd>
            </dl>
          )}
        </Loader>
        <p style={{ marginTop: '1rem' }}>
          <Link to="/activity">See all account activity</Link>
        </p>
      </Card>
      <Card
        title="Where you are signed in"
        actions={
          others > 0 ? (
            <Button variant="secondary" loading={busy} onClick={signOutOthers}>
              Sign out other devices
            </Button>
          ) : null
        }
      >
        <Loader state={sessions}>{(list) => <DeviceList list={list} />}</Loader>
      </Card>
    </div>
  )
}
