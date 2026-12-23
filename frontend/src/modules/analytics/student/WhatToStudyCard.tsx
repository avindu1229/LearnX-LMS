import { Check, Target, X } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import type { ApiState } from '../../../lib/useApi'
import type { Recommendation } from '../api/progressApi'
import { RecommendationItem } from '../shared/RecommendationItem'

/** Topics that I should study next. */
export function WhatToStudyCard({
  recommendations,
  close,
}: {
  recommendations: ApiState<Recommendation[]>
  close: (id: number, status: 'DONE' | 'DISMISSED') => Promise<void>
}) {
  return (
    <Card title="What to study" icon={Target}>
      <Loader state={recommendations}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState title="You are on track">No weak topics right now.</EmptyState>
          ) : (
            list.slice(0, 6).map((r) => (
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
            ))
          )
        }
      </Loader>
    </Card>
  )
}
