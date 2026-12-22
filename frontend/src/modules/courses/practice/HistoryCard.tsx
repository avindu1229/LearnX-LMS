import type { Dispatch, SetStateAction } from 'react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { formatDateTime } from '../../../lib/format'
import type { ApiState } from '../../../lib/useApi'
import { practiceApi, type PracticeSet } from '../api/practiceApi'
import type { Paged } from '../api/sharedTypes'
import { TYPES } from './practiceOptions'

/** My earlier practice sets. */
export function HistoryCard({
  history,
  setSet,
}: {
  history: ApiState<Paged<PracticeSet>>
  setSet: Dispatch<SetStateAction<PracticeSet | null>>
}) {
  return (
    <Card title="Your practice history">
      <Loader state={history}>
        {(p) =>
          p.items.length === 0 ? (
            <p className="muted">No practice sets yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Type</th>
                    <th>Difficulty</th>
                    <th>Score</th>
                    <th>Date</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {p.items.map((s) => (
                    <HistoryRow key={s.id} set={s} setSet={setSet} />
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Loader>
    </Card>
  )
}

/** One earlier set. Open it again to see the answers. */
function HistoryRow({
  set,
  setSet,
}: {
  set: PracticeSet
  setSet: Dispatch<SetStateAction<PracticeSet | null>>
}) {
  return (
    <tr>
      <td>{set.topicName}</td>
      <td>{TYPES.find((t) => t.v === set.questionType)?.l}</td>
      <td>
        <Badge value={set.difficulty} />
      </td>
      <td>{set.checked ? `${set.score} / ${set.total}` : 'Not checked'}</td>
      <td>{formatDateTime(set.createdAt)}</td>
      <td>
        <Button
          className="btn-sm"
          variant="secondary"
          onClick={async () => setSet(await practiceApi.practice(set.id))}
        >
          Open
        </Button>
      </td>
    </tr>
  )
}
