import type { LucideIcon } from 'lucide-react'
import { Hourglass } from 'lucide-react'
import { AreaTrend, BarCompare } from './charts'
import { sampleMarkingQueue, sampleStudyWeek, sampleTopicScores, sampleUpcomingExams } from './sampleData'
import { Card, EmptyState } from './ui'

/** What a placeholder card shows behind the "Coming soon" note. */
export type PreviewKind = 'area' | 'bar' | 'exams' | 'queue'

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
  }
}

/**
 * A dashboard card that marks where a module's real widget will go.
 * With `preview`, it shows a faded example of the future card so the dashboard already looks complete.
 */
export function placeholderWidget(title: string, owner: string, text: string, opts: { preview?: PreviewKind; icon?: LucideIcon } = {}) {
  const Widget = () => (
    <Card title={title} icon={opts.icon}>
      {opts.preview ? (
        <div className="preview" title={text}>
          <div className="preview-body" aria-hidden><Preview kind={opts.preview} /></div>
          <div className="preview-note"><span>Coming soon · {owner}</span></div>
        </div>
      ) : (
        <EmptyState title="Coming soon" icon={Hourglass}>{text} <br /><small>({owner})</small></EmptyState>
      )}
    </Card>
  )
  Widget.displayName = `Placeholder(${title})`
  return Widget
}
