import { Check, Lightbulb, X } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import type { ApiState } from '../../../lib/useApi'
import type { Recommendation } from '../api/progressApi'
import { RecommendationItem } from '../shared/RecommendationItem'
import '../styles/topics.css'

/** What WhatToStudyCard needs. */
type WhatToStudyProps = {
  recommendations: ApiState<Recommendation[]>
  close: (id: number, status: 'DONE' | 'DISMISSED') => Promise<void>
}

/** Suggestions for what to study next. Each one can be done or hidden. */
export function WhatToStudyCard({ recommendations, close }: WhatToStudyProps) {
  return (
    <Card title="Suggestions for you" icon={Lightbulb}>
      <Loader state={recommendations}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState title="You are on track">
              No new suggestions right now. New ones appear after your next result.
            </EmptyState>
          ) : (
            <div className="tips">
              {list.slice(0, 6).map((r) => (
                <RecommendationItem
                  key={r.id}
                  rec={r}
                  actions={
                    <>
                      <Button className="btn-sm" variant="secondary" onClick={() => close(r.id, 'DONE')}>
                        <Check size={14} /> Done
                      </Button>
                      <Button className="btn-sm" variant="ghost" onClick={() => close(r.id, 'DISMISSED')}>
                        <X size={14} /> Not now
                      </Button>
                    </>
                  }
                />
              ))}
            </div>
          )
        }
      </Loader>
    </Card>
  )
}
