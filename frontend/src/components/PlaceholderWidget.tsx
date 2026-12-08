import type { LucideIcon } from 'lucide-react'
import { Award, Hourglass, Lock } from 'lucide-react'
import { AreaTrend, BarCompare } from './charts'
import { sampleBadges, sampleLeaderboard, sampleMarkingQueue, sampleStudyWeek, sampleTopicScores, sampleUpcomingExams } from './sampleData'
import { Card, EmptyState } from './ui'

/** What a placeholder card shows behind the "Coming soon" note. */
export type PreviewKind = 'area' | 'bar' | 'exams' | 'queue' | 'leaderboard' | 'badges'

function Preview({ kind }: { kind: PreviewKind }) {
  switch (kind) {
    case 'area': return <AreaTrend data={sampleStudyWeek} xKey="day" series={[{ key: 'hours', label: 'Hours' }]} height={170} unit=" h" />
    case 'bar': return <BarCompare data={sampleTopicScores} xKey="topic" series={[{ key: 'score', label: 'Avg score' }]} height={170} unit="%" />
    case 'exams': return (
      <ul className="list">{sampleUpcomingExams.map((e) => <li key={e.title}><strong>{e.title}</strong><span className="muted">{e.when}</span></li>)}</ul>
    )
    case 'queue': return (
      <ul className="list">{sampleMarkingQueue.map((q) => <li key={q.title}>{q.title}<span className="badge badge-amber">{q.count} to mark</span></li>)}</ul>
    )
    case 'leaderboard': return (
      <ol className="list leaderboard">
        {sampleLeaderboard.map((p, i) => (
          <li key={p.name} className={'me' in p ? 'me' : undefined}>
            <span className={`rank rank-${i + 1}`}>{i + 1}</span><strong style={{ flex: 1 }}>{p.name}</strong><span className="muted">{p.xp.toLocaleString()} XP</span>
          </li>
        ))}
      </ol>
    )
    case 'badges': return (
      <div className="badge-grid">
        {sampleBadges.map((b) => (
          <div key={b.label} className={`badge-tile ${b.earned ? 'earned' : ''}`}>
            <span className="badge-medal">{b.earned ? <Award size={20} /> : <Lock size={16} />}</span>{b.label}
          </div>
        ))}
      </div>
    )
  }
}

/**
 * A dashboard card that marks where a module's real widget will go.
 * With `preview`, it shows a faded example of the future card so the dashboard already looks complete.
 */
export function placeholderWidget(title: string, owner: string, text: string, opts: { preview?: PreviewKind; icon?: LucideIcon } = {}) {
  const soon = <span className="soon-tag" title={text}><Hourglass size={12} />Soon · {owner.replace('Module ', 'M')}</span>
  const Widget = () => (
    <Card title={title} icon={opts.icon} actions={soon}>
      {opts.preview ? (
        <div className="preview" title={text}>
          <div className="preview-body" aria-hidden><Preview kind={opts.preview} /></div>
          <p className="preview-caption">{text}</p>
        </div>
      ) : (
        <EmptyState title="Coming soon" icon={Hourglass}>{text}</EmptyState>
      )}
    </Card>
  )
  Widget.displayName = `Placeholder(${title})`
  return Widget
}
