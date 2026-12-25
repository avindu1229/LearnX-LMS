import { Card } from '../../../components/Card'
import { Stagger, StaggerItem } from '../../../components/motion/Stagger'
import type { TopicPerformance } from '../api/progressApi'
import { Change, StatusBadge } from '../shared/TopicBadges'
import '../styles/topics.css'

/** What the topic cards need. */
type TopicCardsProps = { topics: TopicPerformance[]; onOpen: (topic: TopicPerformance) => void }

/** All my topics as cards, the weakest first. */
export function TopicCards({ topics, onOpen }: TopicCardsProps) {
  return (
    <Card title="My topics, weakest first">
      {topics.length === 0 ? (
        <p className="muted">No topics assessed yet.</p>
      ) : (
        <Stagger className="topic-cards">
          {topics.map((topic) => (
            <StaggerItem key={topic.topicId}>
              <TopicCard topic={topic} onOpen={onOpen} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </Card>
  )
}

/** One topic. Click to see mistakes and materials. */
function TopicCard({ topic, onOpen }: { topic: TopicPerformance; onOpen: TopicCardsProps['onOpen'] }) {
  return (
    <button type="button" className="topic-card" onClick={() => onOpen(topic)}>
      <span className="topic-card-top">
        <StatusBadge status={topic.status} />
        <Change value={topic.change} />
      </span>
      <span className="topic-card-score">{topic.percentage}%</span>
      <strong>{topic.topicName}</strong>
      <span className="bar">
        <span
          className={`bar-fill bar-${topic.status.toLowerCase()}`}
          style={{ width: `${topic.percentage}%`, display: 'block' }}
        />
      </span>
      <small>
        {topic.questionsCorrect} of {topic.questionsAttempted} questions correct
      </small>
    </button>
  )
}
