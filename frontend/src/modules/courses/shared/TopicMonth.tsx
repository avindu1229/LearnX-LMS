import { formatMonth } from '../../../lib/format'
import type { Topic } from '../api/coursesApi'

/** The month and the package of a topic, next to its number. Shows nothing when the topic has no month. */
export function TopicMonth({ topic }: { topic: Topic }) {
  if (!topic.period) return null
  return (
    <>
      · {formatMonth(topic.period)} · {topic.packageName}
    </>
  )
}
