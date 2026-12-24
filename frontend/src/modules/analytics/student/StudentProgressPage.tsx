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
import { progressApi, type TopicPerformance } from '../api/progressApi'
import { TopicList } from '../shared/TopicList'
import { PerformanceCharts } from './PerformanceCharts'
import { TopicDetailView } from './TopicDetailView'
import { WhatToStudyCard } from './WhatToStudyCard'

/** Student: results over time, topic strengths (weakest first) and what to do next. */
export function StudentProgressPage() {
  const perf = useApi(() => progressApi.performance(), [])
  const topics = useApi(() => progressApi.topics(), [])
  const recs = useApi(progressApi.recommendations, [])
  const [open, setOpen] = useState<TopicPerformance | null>(null)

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
      <PageHeader
        title="My performance"
        subtitle="Built from your released exam results. Topic scores are learning indicators, not official marks."
      />
      <Loader state={perf}>
        {(p) =>
          p.assessmentCount === 0 ? (
            <Card>
              <EmptyState title="No results yet" icon={TrendingUp}>
                Your performance appears after your first exam result is released. Meanwhile, try{' '}
                <Link to="/practice">practice questions</Link>.
              </EmptyState>
            </Card>
          ) : (
            <PerformanceCharts performance={p} topics={topics} />
          )
        }
      </Loader>
      <div className="grid-2 mt">
        <Card title="Topic strengths (weakest first)">
          <Loader state={topics}>
            {(list) =>
              list.length === 0 ? (
                <p className="muted">No topics assessed yet.</p>
              ) : (
                <TopicList topics={list} onOpen={setOpen} />
              )
            }
          </Loader>
        </Card>
        <WhatToStudyCard recommendations={recs} close={close} />
      </div>
      <Modal open={!!open} wide title={open?.topicName ?? ''} onClose={() => setOpen(null)}>
        {open ? <TopicDetailView topicId={open.topicId} /> : null}
      </Modal>
    </>
  )
}
