import type { Topic } from '../api/coursesApi'
import type { PathStop } from '../api/learningPathApi'
import { StopStars } from '../learningPath/StopStars'

/** What to say about a topic: no materials, not tried yet, or the best score. */
function topicStatus(stop: PathStop | undefined) {
  if (!stop || stop.materialCount === 0) return 'No materials yet'
  if (stop.bestPractice === null) return 'Not practised yet'
  return `Best score: ${stop.bestPractice}%`
}

/** The topics of the course as cards, with my stars. A locked topic, or one without materials, cannot be chosen. */
export function TopicPicker({
  topics,
  path,
  chosen,
  onChoose,
}: {
  topics: Topic[]
  path: PathStop[]
  chosen: number
  onChoose: (topicId: number) => void
}) {
  if (topics.length === 0) return <p className="muted">This course has no topics yet.</p>
  return (
    <div className="topic-picker">
      {topics.map((topic, i) => {
        const stop = path.find((p) => p.topicId === topic.id)
        const canUse = topic.isOpen && !!stop?.materialCount
        return (
          <button
            key={topic.id}
            className={`topic-pick ${topic.id === chosen ? 'on' : ''}`}
            aria-pressed={topic.id === chosen}
            disabled={!canUse}
            onClick={() => onChoose(topic.id)}
          >
            <span className="topic-number">{i + 1}</span>
            <span className="task-text">
              <strong>{topic.name}</strong>
              <small>{topic.isOpen ? topicStatus(stop) : 'This month is not open yet'}</small>
            </span>
            {stop ? <StopStars stars={stop.stars} /> : null}
          </button>
        )
      })}
    </div>
  )
}
