import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { AiText } from '../../../components/AiText'
import type { ChatMessage } from '../api/tutorApi'
import { SourceList } from './SourceList'

/** One message. The AI has a small violet face on the left. */
export function MessageBubble({ message, courseId }: { message: ChatMessage; courseId: number }) {
  const fromAi = message.role === 'ASSISTANT'
  return (
    <motion.div
      className={`msg-line ${fromAi ? '' : 'mine'}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {fromAi ? <AiFace /> : null}
      <div className={`msg ${fromAi ? 'msg-ai' : 'msg-user'}`}>
        {fromAi ? <AiText text={message.content} /> : message.content}
        {message.sources.length > 0 ? <SourceList sources={message.sources} courseId={courseId} /> : null}
      </div>
    </motion.div>
  )
}

/** Three moving dots while the AI writes. */
export function TypingBubble() {
  return (
    <div className="msg-line" role="status" aria-label="The AI is writing">
      <AiFace />
      <div className="msg msg-ai">
        <span className="typing">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  )
}

/** The small picture of the AI. */
function AiFace() {
  return (
    <span className="chat-face">
      <Sparkles size={15} />
    </span>
  )
}
