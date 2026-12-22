import { useApi } from '../../../lib/useApi'
import { dashboardApi } from '../api/dashboardApi'
import { HeroRing, PanelSkeleton } from './HeroRing'

/** On the right for admins: if the system is healthy. */
export function AdminPanel() {
  const { data } = useApi(dashboardApi.admin, [])
  if (!data) return <PanelSkeleton />
  const h = data.health
  const hours = h.uptimeHours
  const rows: { name: string; note: string; ok: boolean }[] = [
    { name: 'Database', note: `${h.databaseLatencyMs} ms`, ok: h.database === 'OK' },
    {
      name: 'AI',
      note: h.aiConfigured ? `${h.aiCallsToday} calls today` : 'practice mode (no key)',
      ok: h.aiFailuresToday === 0,
    },
    { name: 'Email', note: h.emailConfigured ? 'ready' : 'not set up', ok: h.emailConfigured },
  ]
  return (
    <div className="hero-panel-row">
      <HeroRing value={100}>
        <small>Running</small>
        <strong>{hours < 1 ? '<1h' : hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`}</strong>
      </HeroRing>
      <div className="hero-panel-stats">
        {rows.map((r) => (
          <div key={r.name}>
            <span className={`hp-pulse hp-${r.ok ? 'ok' : 'warn'}`} />
            <span>
              <strong>{r.name}</strong> {r.note}
            </span>
          </div>
        ))}
        <small>{h.activeSessions} people signed in</small>
      </div>
    </div>
  )
}
