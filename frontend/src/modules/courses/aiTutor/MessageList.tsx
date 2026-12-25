import type { RefObject } from 'react'
import type { ChatMessage } from '../api/tutorApi'
import { followUps } from './chatIdeas'
import { MessageBubble, TypingBubble } from './MessageBubble'

/** What MessageList needs. */
type MessageListProps = {
  messages: ChatMessage[]
  courseId: number
  busy: boolean
  ask: (question: string) => void
  box: RefObject<HTMLDivElement | null>
}

/** All messages of this chat, with short questions to continue. */
export function MessageList({ messages, courseId, busy, ask, box }: MessageListProps) {
  const answered = !busy && messages.at(-1)?.role === 'ASSISTANT'
  return (
    <div className="chat-messages" ref={box}>
      {messages.map((m) => (
        <MessageBubble key={`${m.id}-${m.role}`} message={m} courseId={courseId} />
      ))}
      {busy ? <TypingBubble /> : null}
      {answered ? (
        <div className="follow-ups">
          {followUps.map((question) => (
            <button key={question} className="chip chip-ai" onClick={() => ask(question)}>
              {question}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
