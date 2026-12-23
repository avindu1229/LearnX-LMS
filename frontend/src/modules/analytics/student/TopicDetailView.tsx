import { BookOpen } from 'lucide-react'
import { Link } from 'react-router'
import { AreaTrend } from '../../../components/charts/AreaTrend'
import { BarCompare } from '../../../components/charts/BarCompare'
import { Loader } from '../../../components/Loader'
import { Alert } from '../../../components/Messages'
import { formatDate } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { progressApi } from '../api/progressApi'
import { Change, StatusBadge } from '../shared/TopicBadges'

/** One topic: my trend and what to study. */
export function TopicDetailView({ topicId }: { topicId: number }) {
  const state = useApi(() => progressApi.topic(topicId), [topicId])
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
