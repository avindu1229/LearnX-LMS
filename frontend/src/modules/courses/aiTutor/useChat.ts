import { type FormEvent, useEffect, useRef, useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Lang } from '../api/sharedTypes'
import { type ChatMessage, tutorApi } from '../api/tutorApi'

/** Loads the messages of a chat, and sends new questions to the AI. */
export function useChat(
  initial: string,
  conversationId: number | null,
  ensure: () => Promise<number | null>,
  language: Lang,
  onSent: () => void,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState(initial)
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (conversationId)
      tutorApi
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
      const r = await tutorApi.send(id, { content, language })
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
  return { messages, text, setText, busy, end, send }
}
