import { Loader } from '../../../components/Loader'
import { humanize } from '../../../lib/format'
import { useApi } from '../../../lib/useApi'
import { progressApi, type TopicDetail } from '../api/progressApi'
import { RateBar } from '../shared/RateBar'
import { ScoreRing } from '../shared/ScoreRing'
import { ScoreTrend } from '../shared/ScoreTrend'
import { SmallNote } from '../shared/SmallNote'
import { Change, StatusBadge } from '../shared/TopicBadges'
import { TopicHelp } from './TopicHelp'

/** Sorts the levels: easy, medium, hard. */
const levels = ['EASY', 'MEDIUM', 'HARD']
const easyFirst = (a: { difficulty: string }, b: { difficulty: string }) =>
  levels.indexOf(a.difficulty) - levels.indexOf(b.difficulty)

/** One topic: my score, my trend, my mistakes and what to study. */
export function TopicDetailView({ topicId }: { topicId: number }) {
  const state = useApi(() => progressApi.topic(topicId), [topicId])
  return (
    <Loader state={state}>
      {(topic) => (
        <div className="stack">
          <TopicScore topic={topic} />
          <div className="m4-split even">
            <div className="stack-sm">
              <h3>Score after each exam</h3>
              <ScoreTrend
                height={180}
                points={topic.history.map((h) => ({ title: topic.topicName, date: h.date, score: h.percentage }))}
              />
            </div>
            <div className="stack-sm">
              <h3>By difficulty</h3>
              {[...topic.byDifficulty].sort(easyFirst).map((d) => (
                <RateBar
                  key={d.difficulty}
                  label={humanize(d.difficulty)}
                  percent={(100 * d.correct) / Math.max(1, d.attempted)}
                  text={`${d.correct} of ${d.attempted} correct`}
                />
              ))}
            </div>
          </div>
          <TopicHelp topic={topic} />
          <SmallNote>{topic.note}</SmallNote>
        </div>
      )}
    </Loader>
  )
}

/** The score of the topic and how much was practised. */
function TopicScore({ topic }: { topic: TopicDetail }) {
  if (!topic.performance) return null
  const { percentage, status, change, questionsCorrect, questionsAttempted } = topic.performance
  return (
    <div className="row">
      <ScoreRing value={percentage} label="score" size={96} />
      <div className="stack-sm">
        <div className="row">
          <StatusBadge status={status} /> <Change value={change} />
        </div>
        <span className="muted">
          Exams: {questionsCorrect} of {questionsAttempted} correct. Practice: {topic.practice.correct} of{' '}
          {topic.practice.attempted} correct.
        </span>
      </div>
    </div>
  )
}
