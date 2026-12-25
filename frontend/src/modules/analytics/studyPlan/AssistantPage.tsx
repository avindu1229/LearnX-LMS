import { Send, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { AiText } from '../../../components/AiText'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { PageHeader } from '../../../components/PageHeader'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { studyPlanApi } from '../api/studyPlanApi'

/** Student: ask the AI about your own progress. The AI only gets numbers, topic names and dates. */
export function AssistantPage() {
  const [q, setQ] = useState('')
  const [chat, setChat] = useState<{ q: string; a: string; basedOn: string[] }[]>([])
  const [busy, setBusy] = useState(false)
  const ask = async (question: string) => {
    if (question.trim().length < 3) return
    setBusy(true)
    try {
      const r = await studyPlanApi.assistant(question.trim())
      setChat([...chat, { q: question.trim(), a: r.answer, basedOn: r.basedOn }])
      setQ('')
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const starters = [
    'How am I doing overall?',
    'Which topic should I focus on this week?',
    'Am I ready for my next exam?',
  ]
  return (
    <>
      <PageHeader
        title="AI academic assistant"
        subtitle="Ask about your own results. The AI sees only your scores, topic names and exam dates, never your name."
      />
      <Card ai title="Ask about your progress" icon={Sparkles}>
        <div className="stack">
          {chat.length === 0 ? (
            <div className="row">
              {starters.map((s) => (
                <Button key={s} className="btn-sm" variant="secondary" onClick={() => ask(s)}>
                  {s}
                </Button>
              ))}
            </div>
          ) : null}
          {chat.map((c, i) => (
            <div key={i} className="stack-sm">
              <div className="msg msg-user">{c.q}</div>
              <div className="msg msg-ai">
                <AiText text={c.a} />
                {c.basedOn.length ? (
                  <div className="small muted mt">Based on: {c.basedOn.join(', ')}</div>
                ) : null}
              </div>
            </div>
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
          <form
            className="chat-input"
            onSubmit={(e) => {
              e.preventDefault()
              void ask(q)
            }}
          >
            <input
              className="input"
              style={{ flex: 1 }}
              placeholder="e.g. Why did my score drop?"
              maxLength={500}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button variant="ai" loading={busy}>
              <Send size={16} /> Ask
            </Button>
          </form>
        </div>
      </Card>
    </>
  )
}
