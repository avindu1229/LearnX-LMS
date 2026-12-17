import { STATUS_RANGES, type Priority, type Recommendation, type TopicHistory, type TopicStat, type TopicStatus } from './api'
import './analytics.css'

const statusTone: Record<TopicStatus, string> = { WEAK: 'red', GOOD: 'amber', STRONG: 'green' }
const priorityTone: Record<Priority, string> = { HIGH: 'red', MEDIUM: 'amber', LOW: 'gray' }

export function StatusBadge({ status }: { status: TopicStatus }) {
  return <span className={`badge badge-${statusTone[status]}`}>{status.charAt(0) + status.slice(1).toLowerCase()}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`badge badge-${priorityTone[priority]}`}>{priority.charAt(0) + priority.slice(1).toLowerCase()} priority</span>
}

export function statusOf(percent: number): TopicStatus {
  return percent < STATUS_RANGES.weakBelow ? 'WEAK' : percent < STATUS_RANGES.strongFrom ? 'GOOD' : 'STRONG'
}

export function TopicRow({ name, sub, percent, status, extra }: { name: string; sub?: string; percent: number; status: TopicStatus; extra?: string }) {
  return (
    <div className="topic-row">
      <div className="topic-name"><strong>{name}</strong>{sub ? <small>{sub}</small> : null}</div>
      <div className="bar" role="img" aria-label={`${name}: ${percent}%`}>
        <div className={`bar-fill bar-${status.toLowerCase()}`} style={{ width: `${percent}%` }} />
      </div>
      <div className="topic-score">
        <strong>{percent}%</strong><StatusBadge status={status} />
        {extra ? <small className="muted">{extra}</small> : null}
      </div>
    </div>
  )
}

export function TopicList({ topics }: { topics: TopicStat[] }) {
  return (
    <>
      {topics.map((t) => (
        <TopicRow key={t.topicId} name={t.topicName} sub={`${t.courseCode} · ${t.correct}/${t.answered} correct`} percent={t.percent} status={t.status} />
      ))}
    </>
  )
}

export function RecommendationItem({ rec }: { rec: Recommendation }) {
  return (
    <div className="rec">
      <div className="rec-head"><strong>{rec.message}</strong><PriorityBadge priority={rec.priority} /></div>
      <p>{rec.reason}</p>
    </div>
  )
}

export function ReadinessRing({ score }: { score: number }) {
  return <div className="ring" style={{ ['--p' as string]: score }} role="img" aria-label={`Readiness ${score}%`}><span>{score}%</span></div>
}

const colours = ['var(--brand)', 'var(--red)', 'var(--green)', 'var(--violet)', 'var(--amber)']

/** Simple line chart: one line per topic, percent over time. */
export function HistoryChart({ series }: { series: TopicHistory[] }) {
  const w = 560, h = 220, pad = { l: 34, r: 12, t: 12, b: 26 }
  const dates = series[0]?.points.map((p) => p.date) ?? []
  const x = (i: number) => pad.l + (dates.length < 2 ? 0 : (i * (w - pad.l - pad.r)) / (dates.length - 1))
  const y = (p: number) => pad.t + ((100 - p) * (h - pad.t - pad.b)) / 100
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Topic scores over time">
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}><line className="grid-line" x1={pad.l} x2={w - pad.r} y1={y(g)} y2={y(g)} /><text x={pad.l - 6} y={y(g) + 4} textAnchor="end">{g}</text></g>
        ))}
        {dates.map((d, i) => <text key={d} x={x(i)} y={h - 6} textAnchor="middle">{d.slice(5)}</text>)}
        {series.map((s, si) => (
          <polyline key={s.topicId} fill="none" stroke={colours[si % colours.length]} strokeWidth="2.5" strokeLinejoin="round"
            points={s.points.map((p, i) => `${x(i)},${y(p.percent)}`).join(' ')} />
        ))}
      </svg>
      <div className="chart-legend">
        {series.map((s, si) => <span key={s.topicId}><i style={{ background: colours[si % colours.length] }} />{s.topicName}</span>)}
      </div>
    </>
  )
}
