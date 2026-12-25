import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useApi } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { StopTask } from '../learningPath/StopTask'
import { Choices } from '../shared/Choices'
import { type ChatMode, generalIdeas, topicIdeas } from './chatIdeas'

/** An empty chat: choose a topic, then click a ready question. */
export function ChatWelcome({
  mode,
  courseId,
  firstTopic,
  ask,
}: {
  mode: ChatMode
  courseId: number
  firstTopic: number
  ask: (question: string) => void
}) {
  const topics = useApi(() => (courseId ? coursesApi.topics(courseId) : Promise.resolve([])), [courseId])
  const [topicId, setTopicId] = useState(firstTopic)
  const list = (topics.data ?? []).filter((t) => t.isOpen)
  const topic = list.find((t) => t.id === topicId) ?? list[0]
  const ideas = topic ? topicIdeas(mode, topic.name) : generalIdeas
  return (
    <div className="chat-welcome">
      <span className="chat-face chat-face-big">
        <Sparkles size={26} />
      </span>
      <h2>What do you want to understand today?</h2>
      <p className="muted">Click a question, or type your own below.</p>
      {topic ? (
        <Choices
          label="Topic"
          value={topic.id}
          options={list.map((t) => ({ value: t.id, label: t.name }))}
          onChange={setTopicId}
        />
      ) : null}
      <div className="chat-ideas">
        {ideas.map((idea) => (
          <StopTask
            key={idea.title}
            ai
            icon={idea.icon}
            title={idea.title}
            detail={idea.detail}
            onClick={() => ask(idea.question)}
          />
        ))}
      </div>
    </div>
  )
}
