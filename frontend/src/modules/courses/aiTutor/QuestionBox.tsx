import { Send } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'

/** Type a question. Enter sends it, Shift+Enter makes a new line. */
export function QuestionBox({
  initial,
  busy,
  ask,
}: {
  initial: string
  busy: boolean
  ask: (question: string) => Promise<boolean>
}) {
  const [text, setText] = useState(initial)

  /** Sends the question. If it fails, the text comes back so nothing is lost. */
  const send = async () => {
    if (!text.trim() || busy) return
    setText('')
    if (!(await ask(text))) setText(text)
  }

  return (
    <form
      className="chat-input"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <textarea
        aria-label="Your question"
        placeholder="Type your question…"
        rows={1}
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
