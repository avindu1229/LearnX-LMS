import { Gauge } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { SelectField } from '../../../components/FormFields'
import { Loader } from '../../../components/Loader'
import { Alert, EmptyState } from '../../../components/Messages'
import { PageHeader } from '../../../components/PageHeader'
import { formatDateTime } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { studyPlanApi } from '../api/studyPlanApi'
import { ReadinessRing } from '../shared/ReadinessRing'
import { TopicList } from '../shared/TopicList'

/** Student: how prepared they are for an upcoming exam (transparent formula, not a grade). */
export function ReadinessPage() {
  const exams = useApi(studyPlanApi.upcomingExams, [])
  const [examId, setExamId] = useState(0)
  const id = examId || exams.data?.[0]?.id || 0
  const state = useApi(() => (id ? studyPlanApi.readiness(id) : Promise.resolve(null)), [id])
  const levelText = { NOT_READY: 'Not ready yet', ALMOST_READY: 'Almost ready', READY: 'Ready' }
  return (
    <>
      <PageHeader
        title="Exam readiness"
        subtitle="How prepared you are for your next exam, from your topic results, recent exams and practice."
      />
      <Loader state={exams}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No upcoming exams" icon={Gauge}>
                When an exam is scheduled in your courses, your readiness appears here.
              </EmptyState>
            </Card>
          ) : (
            <div className="stack">
              <Card>
                <SelectField label="Exam" value={id} onChange={(e) => setExamId(Number(e.target.value))}>
                  {list.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title} · {e.courseTitle} · {e.startsAt ? formatDateTime(e.startsAt) : ''}
                    </option>
                  ))}
                </SelectField>
              </Card>
              <Loader state={state}>
                {(r) =>
                  !r ? null : (
                    <div className="grid-2">
                      <Card title="Readiness" icon={Gauge}>
                        <div className="ready">
                          <ReadinessRing score={Number(r.readiness)} />
                          <div className="stack-sm">
                            <strong style={{ fontSize: '1.2rem' }}>{levelText[r.level]}</strong>
                            <span className="small muted">
                              Topic results: {r.components.topicPerformance ?? '—'}% · Recent exams:{' '}
                              {r.components.recentPerformance ?? '—'}% · Practice:{' '}
                              {r.components.practicePerformance ?? '—'}%
                              {r.components.weakTopicPenalty
                                ? ` · weak topics −${r.components.weakTopicPenalty}`
                                : ''}
                            </span>
                          </div>
                        </div>
                        <ul>
                          {r.advice.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                        <Alert kind="info">{r.note}</Alert>
                      </Card>
                      <Card title="Topics in this exam">
                        {r.topics.length === 0 ? (
                          <p className="muted">No results yet on this exam's topics.</p>
                        ) : (
                          <TopicList topics={r.topics} />
                        )}
                        <div className="row mt">
                          <Link className="btn btn-primary btn-sm" to="/student/study-plan">
                            Build a plan for this exam
                          </Link>
                        </div>
                      </Card>
                    </div>
                  )
                }
              </Loader>
            </div>
          )
        }
      </Loader>
    </>
  )
}
