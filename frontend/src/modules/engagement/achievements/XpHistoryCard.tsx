import { Zap } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Pagination } from '../../../components/Pagination'
import { formatDateTime } from '../../../lib/format'
import type { ApiState } from '../../../lib/useApi'
import type { Paged } from '../../courses/api/sharedTypes'
import type { PointsEntry } from '../api/achievementsApi'

/** Where my XP came from. */
export function XpHistoryCard({
  history,
  setPage,
}: {
  history: ApiState<Paged<PointsEntry>>
  setPage: Dispatch<SetStateAction<number>>
}) {
  return (
    <Card title="XP history" icon={Zap}>
      <Loader state={history}>
        {(h) =>
          h.items.length === 0 ? (
            <EmptyState title="No XP yet">
              Open a material or practise a topic to earn your first XP.
            </EmptyState>
          ) : (
            <>
              <ul className="list">
                {h.items.map((p) => (
                  <li key={p.id}>
                    <div className="list-main">
                      <strong>{p.description}</strong>
                      <small className="muted">{formatDateTime(p.createdAt)}</small>
                    </div>
                    <Badge value="AI" label={`+${p.points} XP`} />
                  </li>
                ))}
              </ul>
              <Pagination page={h.page} pageSize={h.pageSize} total={h.total} onPage={setPage} />
            </>
          )
        }
      </Loader>
    </Card>
  )
}
