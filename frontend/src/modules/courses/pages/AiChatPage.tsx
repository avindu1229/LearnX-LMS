import { BookOpen, MessageCirclePlus, Send, Sparkles, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { AiText } from '../../../components/Modal'
import { Button, Card, EmptyState, Loader, PageHeader, SelectField } from '../../../components/ui'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import { coursesApi, LANGS, type ChatMessage, type Lang } from '../api'

/**
 * AI tutor (mode TUTOR) and Ask My Course (mode COURSE) share this page.
 * COURSE answers come only from the course's published materials and show their sources.
 */
export function AiChatPage({ mode }: { mode: 'TUTOR' | 'COURSE' }) {
  const [params] = useSearchParams()
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState<number>(Number(params.get('course')) || 0)
  const effectiveCourse = courseId || (mode === 'COURSE' ? (courses.data?.[0]?.id ?? 0) : 0)
  const convs = useApi(() => coursesApi.conversations(), [])
  const list = (convs.data ?? []).filter(
    (c) => c.mode === mode && (mode === 'TUTOR' || c.courseId === effectiveCourse),
  )
  const [active, setActive] = useState<number | null>(null)
  const [language, setLanguage] = useState<Lang>('EN')
  const usage = useApi(coursesApi.usage, [])

  const newChat = async () => {
    try {
      const c = await coursesApi.createConversation({
        mode,
        courseId: effectiveCourse || undefined,
        language,
      })
      convs.reload()
      setActive(c.id)
      return c.id
    } catch (e) {
      notify.error(errorMessage(e))
      return null
    }
  }
  const remove = async (id: number) => {
    try {
      await coursesApi.deleteConversation(id)
      if (active === id) setActive(null)
      convs.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  const title = mode === 'TUTOR' ? 'AI tutor' : 'Ask my course'
  const subtitle =
    mode === 'TUTOR'
      ? 'Your personal learning assistant. Ask anything, in English, සිංහල or Singlish.'
      : 'Answers come only from your course materials, with the source shown under each answer.'
  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          usage.data ? (
            <span className="badge badge-violet">
              <Sparkles size={12} /> {usage.data.usedToday} / {usage.data.dailyLimit} AI questions today
            </span>
          ) : null
        }
      />
      <div className="row" style={{ marginBottom: '1rem' }}>
        <SelectField
          label={mode === 'TUTOR' ? 'Course (optional)' : 'Course'}
          value={effectiveCourse}
          onChange={(e) => {
            setCourseId(Number(e.target.value))
            setActive(null)
          }}
        >
          {mode === 'TUTOR' ? <option value={0}>Any subject</option> : null}
          {(courses.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Answer language"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Lang)}
        >
          {LANGS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </SelectField>
      </div>
      {mode === 'COURSE' && courses.data && courses.data.length === 0 ? (
        <Card>
          <EmptyState title="Join a course first" icon={BookOpen}>
            Ask my course works with the materials of a course you are enrolled in.
          </EmptyState>
        </Card>
      ) : (
        <div className="chat">
          <Card
            ai
            title="Chats"
            actions={
              <Button variant="ai" className="btn-sm" onClick={newChat}>
                <MessageCirclePlus size={14} /> New
              </Button>
            }
          >
            <Loader state={convs}>
              {() =>
                list.length === 0 ? (
                  <p className="muted small">No chats yet. Ask your first question.</p>
                ) : (
                  <div className="chat-list">
                    {list.map((c) => (
                      <div key={c.id} className="row" style={{ flexWrap: 'nowrap', gap: '0.25rem' }}>
                        <button
                          className={active === c.id ? 'active' : ''}
                          style={{ flex: 1, minWidth: 0 }}
                          onClick={() => setActive(c.id)}
                        >
                          <strong
                            className="small"
                            style={{
                              display: 'block',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {c.title}
                          </strong>
                          <span className="muted small">{c.courseTitle ?? 'General'}</span>
                        </button>
                        <button className="icon-btn" aria-label="Delete chat" onClick={() => remove(c.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )
              }
            </Loader>
          </Card>
          <ChatWindow
            key={active ?? 'new'}
            conversationId={active}
            language={language}
            ensure={newChat}
            mode={mode}
            initial={params.get('q') ?? ''}
            onSent={() => {
              convs.reload()
              usage.reload()
            }}
          />
        </div>
      )}
    </>
  )
}

function ChatWindow({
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
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState(initial)
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (conversationId)
      coursesApi
        .conversation(conversationId)
        .then((c) => setMessages(c.messages))
        .catch(() => setMessages([]))
  }, [conversationId])
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy])

  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    const content = text.trim()
    if (!content || busy) return
    setBusy(true)
    const temp: ChatMessage = {
      id: -1,
      role: 'USER',
      content,
      sources: [],
      createdAt: new Date().toISOString(),
    }
    setMessages((m) => [...m, temp])
    setText('')
    try {
      const id = conversationId ?? (await ensure())
      if (!id) throw new Error('Could not start a chat.')
      const r = await coursesApi.send(id, { content, language })
      setMessages((m) => [...m.filter((x) => x.id !== -1), r.userMessage, r.assistantMessage])
      onSent()
    } catch (err) {
      setMessages((m) => m.filter((x) => x.id !== -1))
      setText(content)
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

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
      <div className="chat-messages">
        {messages.length === 0 ? (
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
        ) : null}
        {messages.map((m) => (
          <motion.div
            key={`${m.id}-${m.role}`}
            className={`msg ${m.role === 'USER' ? 'msg-user' : 'msg-ai'}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {m.role === 'ASSISTANT' ? <AiText text={m.content} /> : m.content}
            {m.sources.length > 0 ? (
              <div className="sources">
                <span className="small muted">Sources from your course:</span>
                {m.sources.map((s, i) => (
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
      <p className="muted small" style={{ margin: '0.5rem 0 0' }}>
        AI can make mistakes. Check important facts with your lecturer. Never share personal details in a
        chat.
      </p>
    </Card>
  )
}
