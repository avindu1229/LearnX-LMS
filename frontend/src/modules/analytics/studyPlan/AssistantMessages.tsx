import { CalendarClock, Sparkles, Target, TrendingUp, Trophy } from 'lucide-react'
import { AiText } from '../../../components/AiText'
import '../styles/assistant.css'

/** One question. The answer is empty while the AI is thinking. */
export type CoachMessage = { question: string; answer?: string; basedOn: string[] }

/** Ready questions for an empty chat. */
const ideas = [
  { icon: TrendingUp, question: 'How am I doing overall?' },
  { icon: Target, question: 'Which topic should I focus on this week?' },
  { icon: CalendarClock, question: 'Am I ready for my next exam?' },
  { icon: Trophy, question: 'What am I good at?' },
]

/** An empty chat: click a ready question to start. */
export function AssistantWelcome({ ask }: { ask: (question: string) => void }) {
  return (
    <div className="chat-welcome">
      <span className="chat-face chat-face-big">
        <Sparkles size={26} />
      </span>
      <h2>What do you want to know?</h2>
      <p className="muted">Pick a question, or type your own below.</p>
      <div className="coach-ideas">
        {ideas.map(({ icon: Icon, question }) => (
          <button key={question} type="button" className="coach-idea" data-ask onClick={() => ask(question)}>
            <Icon size={18} /> {question}
          </button>
        ))}
      </div>
    </div>
  )
}

/** All questions and answers of this chat. */
export function AssistantMessages({ messages }: { messages: CoachMessage[] }) {
  return (
    <div className="chat-messages" aria-live="polite">
      {messages.map((message, i) => (
        <div key={i} className="stack-sm">
          <div className="msg-line mine">
            <div className="msg msg-user">{message.question}</div>
          </div>
          <div className="msg-line">
            <span className="chat-face">
              <Sparkles size={16} />
            </span>
            <div className="msg msg-ai">
              {message.answer ? <AiText text={message.answer} /> : <TypingDots />}
              {message.basedOn.length ? (
                <div className="small muted">Based on: {message.basedOn.join(', ')}</div>
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Three moving dots while the AI is thinking. */
function TypingDots() {
  return (
    <span className="typing" role="status" aria-label="The AI is thinking">
      <i />
      <i />
      <i />
    </span>
  )
}
