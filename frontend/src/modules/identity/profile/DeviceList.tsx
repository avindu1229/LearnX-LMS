import { Badge } from '../../../components/Badge'
import { formatDateTime } from '../../../lib/format'
import type { SessionInfo } from '../api/profileApi'

/** The devices where I am signed in. */
export function DeviceList({ list }: { list: SessionInfo[] }) {
  return (
    <ul className="list">
      {list.map((s, i) => (
        <li key={i}>
          <span>
            <strong>{s.device}</strong>
            {s.isCurrent ? (
              <>
                {' '}
                <Badge value="ACTIVE" label="This device" />
              </>
            ) : null}
            <br />
            <span className="muted small">
              Since {formatDateTime(s.createdAt)}
              {s.ipAddress ? ` · ${s.ipAddress}` : ''}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
