import { Send, Sparkles } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { studyPlanApi } from '../api/studyPlanApi'
import { PageHero } from '../shared/PageHero'
import { AssistantFacts } from './AssistantFacts'
import { AssistantMessages, AssistantWelcome, type CoachMessage } from './AssistantMessages'

/** Student: ask the AI about your own progress. The AI only gets numbers, topic names and dates. */
export function AssistantPage() {
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<CoachMessage[]>([])
  const [busy, setBusy] = useState(false)

  /** Sends one question. If it fails, the question goes back into the text box. */
  const ask = async (typed: string) => {
    const question = typed.trim()
    if (question.length < 3 || busy) return
    setBusy(true)
    setText('')
    setMessages([...messages, { question, basedOn: [] }])
    try {
      const reply = await studyPlanApi.assistant(question)
      setMessages([...messages, { question, ...reply }])
    } catch (e) {
      setMessages(messages)
      setText(question)
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const send = (e: FormEvent) => {
    e.preventDefault()
    void ask(text)
  }

  return (
    <>
      <PageHero
        look="ai"
        icon={Sparkles}
        page="AI assistant"
        title="Ask about your own progress"
        subtitle="Short answers and next steps, made from your real results."
      />
      <div className="m4-split">
        <Card ai>
          <div className="chat-window">
            {messages.length ? <AssistantMessages messages={messages} /> : <AssistantWelcome ask={ask} />}
            <form className="chat-input" onSubmit={send}>
              <textarea
                rows={1}
                aria-label="Your question"
                placeholder="Why did my score drop?"
                maxLength={500}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e)
                }}
              />
              <Button variant="ai" loading={busy} disabled={text.trim().length < 3}>
                <Send size={16} /> Ask
              </Button>
            </form>
          </div>
        </Card>
        <AssistantFacts />
      </div>
    </>
  )
}
