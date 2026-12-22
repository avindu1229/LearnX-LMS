import { Card } from '../../../components/Card'
import type { Lang } from '../api/sharedTypes'
import { MessageList } from './MessageList'
import { QuestionBox } from './QuestionBox'
import { useChat } from './useChat'

/** The open chat: the messages and the box to type in. */
export function ChatWindow({
  conversationId,
  language,
  ensure,
  mode,
  initial,
  onSent,
}: {
  conversationId: number | null
  language: Lang
  ensure: () => Promise<number | null>
  mode: 'TUTOR' | 'COURSE'
  initial: string
  onSent: () => void
}) {
  const { messages, text, setText, busy, end, send } = useChat(
    initial,
    conversationId,
    ensure,
    language,
    onSent,
  )

  const starters =
    mode === 'TUTOR'
      ? ['Explain photosynthesis simply', 'Give me 3 tips to remember formulas', 'ඕම් නියමය සරලව පැහැදිලි කරන්න']
      : [
          'Summarise the main points of this course',
          'What are the key formulas?',
          'Explain the first topic with an example',
        ]
  return (
    <Card ai className="chat-window">
      <MessageList messages={messages} starters={starters} setText={setText} busy={busy} end={end} />
      <QuestionBox send={send} text={text} setText={setText} busy={busy} />
      <p className="muted small" style={{ margin: '0.5rem 0 0' }}>
        AI can make mistakes. Check important facts with your lecturer. Never share personal details in a
        chat.
      </p>
    </Card>
  )
}
