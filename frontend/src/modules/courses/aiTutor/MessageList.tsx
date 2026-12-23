import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { AiText } from '../../../components/AiText'
import type { ChatMessage } from '../api/tutorApi'

/** What MessageList needs. */
type MessageListProps = {
  messages: ChatMessage[]
  starters: string[]
  setText: Dispatch<SetStateAction<string>>
  busy: boolean
  end: RefObject<HTMLDivElement | null>
}

/** All messages of this chat. */
export function MessageList({ messages, starters, setText, busy, end }: MessageListProps) {
  return (
    <div className="chat-messages">
      {messages.length === 0 ? <ChatStarters starters={starters} setText={setText} /> : null}
      {messages.map((m) => (
        <MessageBubble key={`${m.id}-${m.role}`} message={m} />
      ))}
      {busy ? (
        <div className="msg msg-ai">
          <span className="typing">
            <i />
            <i />
            <i />
          </span>
        </div>
      ) : null}
      <div ref={end} />
    </div>
  )
}

/** Example questions to begin with. */
function ChatStarters({
  starters,
  setText,
}: {
  starters: string[]
  setText: Dispatch<SetStateAction<string>>
}) {
  return (
    <div className="empty" style={{ margin: 'auto' }}>
      <span className="empty-icon" style={{ background: 'var(--ai-soft)', color: 'var(--ai)' }}>
        <Sparkles size={20} />
      </span>
      <strong>Ask your first question</strong>
      <div className="row" style={{ justifyContent: 'center' }}>
        {starters.map((s) => (
          <button
            key={s}
            className="badge badge-violet clickable"
            style={{ border: 0, padding: '0.4rem 0.7rem' }}
            onClick={() => setText(s)}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

/** One message, with the materials that the AI used. */
function MessageBubble({ message }: { message: ChatMessage }) {
  return (
    <motion.div
      className={`msg ${message.role === 'USER' ? 'msg-user' : 'msg-ai'}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {message.role === 'ASSISTANT' ? <AiText text={message.content} /> : message.content}
      {message.sources.length > 0 ? (
        <div className="sources">
          <span className="small muted">Sources from your course:</span>
          {message.sources.map((s, i) => (
            <div key={s.sectionId} className="source">
              <strong>
                [{i + 1}] {s.materialTitle}
                {s.pageNumber ? `, page ${s.pageNumber}` : ''}
              </strong>
              <br />
              {s.snippet}
            </div>
          ))}
        </div>
      ) : null}
    </motion.div>
  )
}
