import { History } from 'lucide-react'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { formatDate } from '../../../lib/format'
import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import { percent } from '../api/learningPathApi'
import { practiceApi, type PracticeSet } from '../api/practiceApi'
import type { Paged } from '../api/sharedTypes'
import { starScore, typeChoices } from './practiceOptions'

/** My earlier practices in this course. Click one to see the answers, or to finish it. */
export function HistoryCard({
  history,
  onOpen,
}: {
  history: ApiState<Paged<PracticeSet>>
  onOpen: (set: PracticeSet) => void
}) {
  const open = async (id: number) => {
    try {
      onOpen(await practiceApi.practice(id))
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <Card title="My practices" icon={History}>
      <Loader state={history}>
        {({ items }) => (
          <div className="stack-sm">
            {items.length === 0 ? <p className="muted">Your scores will be here.</p> : null}
            {items.map((set) => (
              <button key={set.id} className="task" onClick={() => open(set.id)}>
                <ScoreBubble set={set} />
                <span className="task-text">
                  <strong>{set.topicName}</strong>
                  <small>
                    {typeChoices.find((t) => t.value === set.questionType)?.label} ·{' '}
                    {formatDate(set.createdAt)}
                  </small>
                </span>
              </button>
            ))}
          </div>
        )}
      </Loader>
    </Card>
  )
}

/** The score in a small box. Gold means 80% or more. */
function ScoreBubble({ set }: { set: PracticeSet }) {
  if (!set.checked) return <span className="score-bubble">Finish</span>
  if (set.questionType === 'SHORT_ANSWER') return <span className="score-bubble">Done</span>
  const score = percent(set.score ?? 0, set.total)
  return <span className={`score-bubble ${score >= starScore ? 'gold' : ''}`}>{score}%</span>
}
