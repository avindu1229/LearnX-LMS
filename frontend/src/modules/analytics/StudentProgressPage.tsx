import { BookOpen, Check, Target, TrendingUp, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Modal } from '../../components/Modal'
import { AreaTrend, BarCompare } from '../../components/charts'
import { Alert, Button, Card, EmptyState, Loader, PageHeader, StatCard } from '../../components/ui'
import { formatDate } from '../../lib/format'
import { notify } from '../../lib/notify'
import { errorMessage, useApi } from '../../lib/useApi'
import { analyticsApi, trendLabel, type TopicPerformance } from './api'
import { Change, RecommendationItem, StatusBadge, TopicList } from './parts'

/** Student: results over time, topic strengths (weakest first) and what to do next. */
export function StudentProgressPage() {
  const perf = useApi(() => analyticsApi.performance(), [])
  const topics = useApi(() => analyticsApi.topics(), [])
  const recs = useApi(analyticsApi.recommendations, [])
  const [open, setOpen] = useState<TopicPerformance | null>(null)

  const close = async (id: number, status: 'DONE' | 'DISMISSED') => {
    try {
      await analyticsApi.setRecommendation(id, status)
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
            <div className="stack">
              <div className="grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
                <StatCard
                  label="Average result"
                  value={Number(p.overallPercentage)}
                  suffix="%"
                  icon={Target}
                />
                <StatCard label="Exams with results" value={p.assessmentCount} tone="sky" />
                <StatCard
                  label="Trend"
                  value={trendLabel[p.trend]}
                  tone={p.trend === 'DECLINING' ? 'red' : p.trend === 'IMPROVING' ? 'green' : 'amber'}
                  hint={p.change != null ? `${p.change > 0 ? '+' : ''}${p.change} points` : undefined}
                />
                <Loader state={topics}>
                  {(t) => (
                    <StatCard
                      label="Weak topics"
                      value={t.filter((x) => x.status === 'WEAK').length}
                      tone="red"
                    />
                  )}
                </Loader>
              </div>
              <div className="grid-2">
                <Card title="Results over time">
                  <AreaTrend
                    data={p.history.map((h) => ({ exam: h.title, score: Number(h.percentage) }))}
                    xKey="exam"
                    series={[{ key: 'score', label: 'Score' }]}
                    unit="%"
                  />
                </Card>
                <Card title="By course">
                  <BarCompare
                    data={p.courses.map((c) => ({ course: c.title, avg: Number(c.percentage) }))}
                    xKey="course"
                    series={[{ key: 'avg', label: 'Average' }]}
                    unit="%"
                  />
                </Card>
              </div>
            </div>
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
        <Card title="What to study" icon={Target}>
          <Loader state={recs}>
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
      </div>
      <Modal open={!!open} wide title={open?.topicName ?? ''} onClose={() => setOpen(null)}>
        {open ? <TopicDetailView topicId={open.topicId} /> : null}
      </Modal>
    </>
  )
}

function TopicDetailView({ topicId }: { topicId: number }) {
  const state = useApi(() => analyticsApi.topic(topicId), [topicId])
  return (
    <Loader state={state}>
      {(t) => (
        <div className="stack">
          {t.performance ? (
            <div className="row">
              <span className="big-number">{t.performance.percentage}%</span>
              <StatusBadge status={t.performance.status} />
              <Change value={t.performance.change} />
              <span className="small muted">
                {t.performance.questionsCorrect} of {t.performance.questionsAttempted} questions correct
              </span>
            </div>
          ) : null}
          <div className="grid-2">
            <div>
              <strong className="small">By difficulty</strong>
              <BarCompare
                height={160}
                data={t.byDifficulty.map((d) => ({
                  level: d.difficulty.toLowerCase(),
                  correct: d.correct,
                  wrong: d.attempted - d.correct,
                }))}
                xKey="level"
                series={[
                  { key: 'correct', label: 'Correct' },
                  { key: 'wrong', label: 'Wrong' },
                ]}
              />
            </div>
            <div>
              <strong className="small">Topic score after each exam</strong>
              <AreaTrend
                height={160}
                data={t.history.map((h) => ({ date: formatDate(h.date), pct: Number(h.percentage) }))}
                xKey="date"
                series={[{ key: 'pct', label: 'Score' }]}
                unit="%"
              />
            </div>
          </div>
          <div className="small muted">
            Practice on this topic: {t.practice.correct} of {t.practice.attempted} correct.
          </div>
          {t.recentMistakes.length ? (
            <div>
              <strong className="small">Recent mistakes</strong>
              <ul className="small">
                {t.recentMistakes.map((m) => (
                  <li key={`${m.questionId}${m.date}`}>
                    {m.text} <span className="muted">({m.examTitle})</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {t.resources.length ? (
            <div>
              <strong className="small">Study this next</strong>
              <div className="stack-sm">
                {t.resources.map((r) => (
                  <Link key={`${r.kind}${r.id}`} to={r.link} className="material">
                    <span className="row">
                      <BookOpen size={15} /> {r.title}
                    </span>
                    <span className="small muted">{r.kind.replace('_', ' ').toLowerCase()}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
          <Alert kind="info">{t.note}</Alert>
        </div>
      )}
    </Loader>
  )
}
