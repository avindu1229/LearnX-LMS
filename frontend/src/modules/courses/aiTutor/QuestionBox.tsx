import { Send } from 'lucide-react'
import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { Button } from '../../../components/Button'

/** What QuestionBox needs. */
type QuestionBoxProps = {
  send: (e?: FormEvent) => Promise<void>
  text: string
  setText: Dispatch<SetStateAction<string>>
  busy: boolean
}

/** Type a question. Enter sends it, Shift+Enter makes a new line. */
export function QuestionBox({ send, text, setText, busy }: QuestionBoxProps) {
  return (
    <form className="chat-input" onSubmit={send}>
      <textarea
        aria-label="Your question"
        placeholder="Type your question…"
        maxLength={2000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            send()
          }
        }}
      />
      <Button variant="ai" type="submit" loading={busy} disabled={!text.trim()}>
        <Send size={16} /> Ask
      </Button>
    </form>
  )
}
