import { Card } from '../../../components/Card'
import type { Lang } from '../api/sharedTypes'
import type { ChatMode } from './chatIdeas'
import { ChatWelcome } from './ChatWelcome'
import { MessageList } from './MessageList'
import { QuestionBox } from './QuestionBox'
import { useChat } from './useChat'

/** What ChatWindow needs. */
type ChatWindowProps = {
  mode: ChatMode
  chatId: number | null
  courseId: number
  language: Lang
  firstTopic: number
  firstQuestion: string
  startChat: () => Promise<number>
  onSent: () => void
}

/** The open chat: the messages and the box to type in. */
export function ChatWindow(props: ChatWindowProps) {
  const { mode, chatId, courseId, language, firstTopic, firstQuestion, startChat, onSent } = props
  const { messages, busy, ask, box } = useChat(chatId, startChat, language, onSent)
  const empty = chatId === null && messages.length === 0
  return (
    <Card ai className="chat-window">
      {empty ? (
        <ChatWelcome key={courseId} mode={mode} courseId={courseId} firstTopic={firstTopic} ask={ask} />
      ) : (
        <MessageList messages={messages} courseId={courseId} busy={busy} ask={ask} box={box} />
      )}
      <QuestionBox initial={firstQuestion} busy={busy} ask={ask} />
      <p className="muted small chat-note">
        AI can make mistakes. Check important facts with your lecturer. Never share personal details in a
        chat.
      </p>
    </Card>
  )
}
