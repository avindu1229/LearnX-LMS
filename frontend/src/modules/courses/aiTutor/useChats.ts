import { useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage, useApi } from '../../../lib/useApi'
import type { Lang } from '../api/sharedTypes'
import { tutorApi } from '../api/tutorApi'
import type { ChatMode } from './chatIdeas'

/** My saved chats: which one is open, and how to open, start and delete one. */
export function useChats(mode: ChatMode, courseId: number, language: Lang) {
  const saved = useApi(() => tutorApi.conversations(), [])
  const [openId, setOpenId] = useState<number | null>(null)
  // A new number gives a fresh chat window. It changes only when the student opens another chat.
  const [windowKey, setWindowKey] = useState(0)

  // The tutor shows all its chats. Ask my course shows only the chats of this course.
  const chats = (saved.data ?? []).filter(
    (chat) => chat.mode === mode && (mode === 'TUTOR' || chat.courseId === courseId),
  )

  /** Opens a saved chat. null opens an empty one. */
  const open = (id: number | null) => {
    setOpenId(id)
    setWindowKey((key) => key + 1)
  }

  /** Saves a new chat for the first question. The window stays the same, so the question stays visible. */
  const start = async () => {
    const chat = await tutorApi.createConversation({ mode, courseId: courseId || undefined, language })
    setOpenId(chat.id)
    return chat.id
  }

  /** Deletes a chat. */
  const remove = async (id: number) => {
    if (!window.confirm('Delete this chat?')) return
    try {
      await tutorApi.deleteConversation(id)
      if (openId === id) open(null)
      saved.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return { chats, openId, windowKey, open, start, remove, reload: saved.reload }
}
