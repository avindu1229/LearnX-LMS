import { useState } from 'react'
import { Button } from '../../../components/Button'
import { Loader } from '../../../components/Loader'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import {
  categoryLabel,
  type NotificationCategory,
  notificationsApi,
  type Preference,
} from '../api/notificationsApi'

/** Turn each kind of notification on or off. Security messages are always on. */
export function PreferencesForm({ onDone }: { onDone: () => void }) {
  const state = useApi(notificationsApi.preferences, [])
  const [busy, setBusy] = useState(false)
  const toggle = (rows: Preference[], c: NotificationCategory, key: 'inAppEnabled' | 'emailEnabled') =>
    state.setData(rows.map((r) => (r.category === c && !r.locked ? { ...r, [key]: !r[key] } : r)))
  const save = async (rows: Preference[]) => {
    setBusy(true)
    try {
      await notificationsApi.savePreferences(rows)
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
