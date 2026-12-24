import { useEffect, useRef, useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Lang } from '../api/sharedTypes'
import { type ChatMessage, tutorApi } from '../api/tutorApi'

/** My question, shown at once while the AI is still thinking. The id -1 marks it as not saved yet. */
const waitingMessage = (content: string): ChatMessage => ({
  id: -1,
  role: 'USER',
  content,
  sources: [],
  createdAt: new Date().toISOString(),
})

/** Loads the messages of a chat, and sends new questions to the AI. */
export function useChat(
  chatId: number | null,
  startChat: () => Promise<number>,
  language: Lang,
  onSent: () => void,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [busy, setBusy] = useState(false)
  // A chat that starts here is already on the screen, so it must not be loaded again.
  const startedHere = useRef(chatId === null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!chatId || startedHere.current) return
    tutorApi
      .conversation(chatId)
      .then((chat) => setMessages(chat.messages))
      .catch((e) => notify.error(errorMessage(e)))
  }, [chatId])

  // Always show the newest message.
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' })
  }, [messages, busy])

  /** Sends one question. Gives back true when the answer arrived. */
  const ask = async (question: string) => {
    if (busy) return false
    setBusy(true)
    setMessages((old) => [...old, waitingMessage(question)])
    try {
      const id = chatId ?? (await startChat())
      const reply = await tutorApi.send(id, { content: question, language })
      setMessages((old) => [...old.filter((m) => m.id !== -1), reply.userMessage, reply.assistantMessage])
      onSent()
      return true
    } catch (e) {
      setMessages((old) => old.filter((m) => m.id !== -1))
      notify.error(errorMessage(e))
      return false
    } finally {
      setBusy(false)
    }
  }
  return { messages, busy, ask, box }
}
