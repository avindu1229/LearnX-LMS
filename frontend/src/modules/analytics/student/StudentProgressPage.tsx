import { TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { Modal } from '../../../components/Modal'
import { PageHeader } from '../../../components/PageHeader'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { type Performance, progressApi, type TopicPerformance } from '../api/progressApi'
import { NextStepCard } from '../shared/NextStepCard'
import { SmallNote } from '../shared/SmallNote'
import { PerformanceCharts } from './PerformanceCharts'
import { PerformanceHero } from './PerformanceHero'
import { TopicCards } from './TopicCards'
import { TopicDetailView } from './TopicDetailView'
import { WhatToStudyCard } from './WhatToStudyCard'

/** Student: my average, my results over time, my topics and what to do next. */
export function StudentProgressPage() {
  const performance = useApi(() => progressApi.performance(), [])
  return (
    <Loader state={performance}>
      {(p) => (p.assessmentCount === 0 ? <NoResults /> : <Results performance={p} />)}
    </Loader>
  )
}

/** The page before the first result. */
function NoResults() {
  return (
    <>
      <PageHeader title="My performance" />
      <Card>
        <EmptyState title="No results yet" icon={TrendingUp}>
          Your performance appears after your first exam result is released. Meanwhile, try{' '}
          <Link to="/practice">practice questions</Link>.
        </EmptyState>
      </Card>
    </>
  )
}

/** The page with results. */
function Results({ performance }: { performance: Performance }) {
  const topics = useApi(() => progressApi.topics(), [])
  const recs = useApi(progressApi.recommendations, [])
  const [open, setOpen] = useState<TopicPerformance | null>(null)

  /** Marks a suggestion as done, or hides it. */
  const close = async (id: number, status: 'DONE' | 'DISMISSED') => {
    try {
      await progressApi.setRecommendation(id, status)
      notify.success(status === 'DONE' ? 'Nice work! +5 XP' : 'Hidden')
      recs.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  return (
    <>
      <PerformanceHero performance={performance} topics={topics.data ?? []} />
      <div className="m4-split">
        <PerformanceCharts performance={performance} />
        <NextStepCard />
      </div>
      <Loader state={topics}>{(list) => <TopicCards topics={list} onOpen={setOpen} />}</Loader>
      <WhatToStudyCard recommendations={recs} close={close} />
      <SmallNote>{performance.note}</SmallNote>
      <Modal open={!!open} wide title={open?.topicName ?? ''} onClose={() => setOpen(null)}>
        {open ? <TopicDetailView topicId={open.topicId} /> : null}
      </Modal>
    </>
  )
}
