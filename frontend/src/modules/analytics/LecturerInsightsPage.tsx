import { ChartColumn, Grid3x3, Search, UserSearch, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AreaTrend, BarCompare } from '../../components/charts'
import { Alert, Badge, Card, EmptyState, Loader, PageHeader, StatCard, TextField } from '../../components/ui'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useCoursePick } from '../assessment/components'
import { analyticsApi, statusLabel, trendLabel } from './api'
import { RecommendationItem, StatusBadge, TopicList, TopicRow, toneOf } from './parts'

/** Lecturer: how one of their classes is doing: averages, trend, score bands, topics and question quality. */
export function LecturerInsightsPage() {
  const { courses, cid, picker } = useCoursePick()
  const overview = useApi(() => (cid ? analyticsApi.classOverview(cid) : Promise.resolve(null)), [cid])
  const topics = useApi(() => (cid ? analyticsApi.classTopics(cid) : Promise.resolve([])), [cid])
  const questions = useApi(() => (cid ? analyticsApi.questionStats(cid) : Promise.resolve([])), [cid])
  return (
    <>
      <PageHeader
        title="Class analytics"
        subtitle="From released results of students active in the course. Topic scores are learning indicators."
      />
      {courses.data?.length === 0 ? (
        <Card>
          <EmptyState title="No courses yet" icon={ChartColumn} />
        </Card>
      ) : (
        <div className="stack">
          <Card>{picker}</Card>
          <Loader state={overview}>
            {(o) =>
              !o ? null : (
                <>
                  <div
                    className="grid-3"
                    style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}
                  >
                    <StatCard label="Students" value={o.studentCount} icon={Users} />
                    <StatCard label="With results" value={o.assessedCount} tone="sky" />
                    <StatCard
                      label="Class average"
                      value={o.classAverage == null ? '—' : Number(o.classAverage)}
                      suffix={o.classAverage == null ? '' : '%'}
                      tone="amber"
                    />
                    <StatCard
                      label="Pass rate"
                      value={o.passRate == null ? '—' : Number(o.passRate)}
                      suffix={o.passRate == null ? '' : '%'}
                      tone="green"
                    />
                  </div>
                  {o.assessedCount === 0 ? (
                    <Alert kind="info">
                      No released results yet. Analytics fill in after you release an exam.
                    </Alert>
                  ) : (
                    <div className="grid-2">
                      <Card title="Class average per exam">
                        <AreaTrend
                          data={o.trend.map((t) => ({ exam: t.title, avg: Number(t.average) }))}
                          xKey="exam"
                          series={[{ key: 'avg', label: 'Average' }]}
                          unit="%"
                        />
                      </Card>
                      <Card title="Students by score band">
                        <BarCompare
                          data={o.distribution.map((d) => ({ band: d.band, students: d.count }))}
                          xKey="band"
                          series={[{ key: 'students', label: 'Students' }]}
                        />
                      </Card>
                    </div>
                  )}
                </>
              )
            }
          </Loader>
          <div className="grid-2">
            <Card title="Topics (class average)">
              <Loader state={topics}>
                {(list) =>
                  list.every((t) => t.classPercentage == null) ? (
                    <p className="muted">No topic results yet.</p>
                  ) : (
                    list
                      .filter((t) => t.classPercentage != null)
                      .sort((a, b) => Number(a.classPercentage) - Number(b.classPercentage))
                      .map((t) => (
                        <TopicRow
                          key={t.topicId}
                          name={t.topicName}
                          sub={`${t.studentsWeak} of ${t.studentsAssessed} students weak`}
                          percent={Number(t.classPercentage)}
                          status={t.status!}
                        />
                      ))
                  )
                }
              </Loader>
            </Card>
            <Card title="Question quality">
              <Loader state={questions}>
                {(list) =>
                  list.length === 0 ? (
                    <p className="muted">No answered questions yet.</p>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Question</th>
                            <th>Answers</th>
                            <th>Correct</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {list.slice(0, 12).map((q) => (
                            <tr key={q.questionId}>
                              <td>
                                {q.text}
                                <div className="small muted">
                                  {q.topicName} · {q.difficulty.toLowerCase()}
                                </div>
                              </td>
                              <td>{q.attempts}</td>
                              <td>{q.correctRate}%</td>
                              <td>
                                {q.flag ? (
                                  <Badge
                                    value={q.flag === 'TOO_HARD' ? 'REJECTED' : 'PENDING'}
                                    label={q.flag === 'TOO_HARD' ? 'Too hard?' : 'Too easy?'}
                                  />
                                ) : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                }
              </Loader>
            </Card>
          </div>
        </div>
      )}
    </>
  )
}

/** Lecturer: student × topic grid. Red cells show where to re-teach. */
export function HeatmapPage() {
  const { cid, picker } = useCoursePick()
  const state = useApi(() => (cid ? analyticsApi.heatmap(cid) : Promise.resolve(null)), [cid])
  return (
    <>
      <PageHeader
        title="Topic heatmap"
        subtitle="Each cell is a student's score on a topic in released exams. Click a name for that student's profile."
      />
      <div className="stack">
        <Card>{picker}</Card>
        <Loader state={state}>
          {(h) =>
            !h ? null : h.students.length === 0 ? (
              <Card>
                <EmptyState title="No students yet" icon={Grid3x3} />
              </Card>
            ) : (
              <Card>
                <div className="row small" style={{ marginBottom: '0.75rem' }}>
                  {(['WEAK', 'NEEDS_IMPROVEMENT', 'GOOD', 'STRONG'] as const).map((s) => (
                    <span key={s} className={`badge ${toneOf(s)}`}>
                      {statusLabel[s]}
                    </span>
                  ))}
                  <span className="badge tone-none">No result</span>
                </div>
                <div className="table-wrap">
                  <table className="heat-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        {h.topics.map((t) => (
                          <th key={t.id}>{t.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {h.students.map((s) => (
                        <tr key={s.studentId}>
                          <td>
                            <Link to={`/lecturer/student-insights?course=${cid}&student=${s.studentId}`}>
                              {s.fullName}
                            </Link>
                            <div className="small muted">{s.studentNumber}</div>
                          </td>
                          {s.cells.map((c) => (
                            <td key={c.topicId} className={`cell ${toneOf(c.status)}`}>
                              {c.percentage == null ? '—' : `${Math.round(Number(c.percentage))}%`}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )
          }
        </Loader>
      </div>
    </>
  )
}

/** Lecturer: students of a course (weakest first) and one student's learning profile. */
export function StudentInsightsPage() {
  const [params, setParams] = useSearchParams()
  const { cid, picker } = useCoursePick(Number(params.get('course')) || 0)
  const [search, setSearch] = useState('')
  const list = useApi(
    () => (cid ? analyticsApi.classStudents(cid, search) : Promise.resolve([])),
    [cid, search],
  )
  const studentId = Number(params.get('student')) || 0
  const insight = useApi(
    () => (cid && studentId ? analyticsApi.insight(studentId, cid) : Promise.resolve(null)),
    [cid, studentId],
  )
  return (
    <>
      <PageHeader
        title="Student insights"
        subtitle="Only students active in your course. Use it to help someone who is falling behind."
      />
      <div className="grid-2">
        <Card title="Students" icon={Users}>
          <div className="form-row">
            {picker}
            <TextField
              label="Search"
              placeholder="Name or student number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Loader state={list}>
            {(rows) =>
              rows.length === 0 ? (
                <p className="muted">No students.</p>
              ) : (
                <div className="stack-sm mt">
                  {rows.map((s) => (
                    <button
                      key={s.studentId}
                      type="button"
                      className={`material clickable${s.studentId === studentId ? ' selected' : ''}`}
                      style={{
                        textAlign: 'left',
                        font: 'inherit',
                        background: s.studentId === studentId ? 'var(--brand-soft)' : undefined,
                      }}
                      onClick={() => setParams({ course: String(cid), student: String(s.studentId) })}
                    >
                      <span>
                        <strong>{s.fullName}</strong>
                        <div className="small muted">
                          {s.studentNumber} · {trendLabel[s.trend]}
                        </div>
                      </span>
                      <span className="row small">
                        {s.overallPercentage != null ? `${s.overallPercentage}%` : '—'}
                        {s.weakTopics ? <Badge value="REJECTED" label={`${s.weakTopics} weak`} /> : null}
                      </span>
                    </button>
                  ))}
                </div>
              )
            }
          </Loader>
        </Card>
        <Loader state={insight}>
          {(i) =>
            !i ? (
              <Card>
                <EmptyState title="Choose a student" icon={UserSearch}>
                  Pick a student to see their topics, results and what the system recommends.
                </EmptyState>
              </Card>
            ) : (
              <Card title={`${i.student.fullName} · ${i.student.studentNumber ?? ''}`} icon={Search}>
                <div className="row">
                  <span className="big-number">
                    {i.performance.overallPercentage ?? '—'}
                    {i.performance.overallPercentage != null ? '%' : ''}
                  </span>
                  <span className="small muted">
                    {i.performance.assessmentCount} results · {trendLabel[i.performance.trend]} · practice{' '}
                    {i.practice.correct}/{i.practice.attempted} correct
                  </span>
                </div>
                {i.performance.history.length > 1 ? (
                  <AreaTrend
                    height={150}
                    data={i.performance.history.map((h) => ({
                      date: formatDate(h.releasedAt),
                      pct: Number(h.percentage),
                    }))}
                    xKey="date"
                    series={[{ key: 'pct', label: 'Score' }]}
                    unit="%"
                  />
                ) : null}
                <strong className="small">Topics</strong>
                {i.topics.length ? (
                  <TopicList topics={i.topics} />
                ) : (
                  <p className="muted">No topic results.</p>
                )}
                {i.recommendations.length ? (
                  <>
                    <strong className="small">System suggestions for this student</strong>
                    {i.recommendations.map((r) => (
                      <RecommendationItem
                        key={r.id}
                        rec={{ ...r, courseId: cid, topicId: 0, status: 'NEW', resources: [], createdAt: '' }}
                      />
                    ))}
                  </>
                ) : null}
                {i.topics.some((t) => t.status === 'WEAK') ? (
                  <div className="row small mt">
                    {i.topics
                      .filter((t) => t.status === 'WEAK')
                      .map((t) => (
                        <StatusBadge key={t.topicId} status={t.status} />
                      ))}
                  </div>
                ) : null}
              </Card>
            )
          }
        </Loader>
      </div>
    </>
  )
}
