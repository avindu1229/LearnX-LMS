import type { Dispatch, SetStateAction } from 'react'
import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import type { Lang } from '../api/sharedTypes'
import { type Conversation, tutorApi } from '../api/tutorApi'

/** Starts a new chat, or deletes one. */
export function useChatActions(
  mode: 'TUTOR' | 'COURSE',
  effectiveCourse: number,
  language: Lang,
  convs: ApiState<Conversation[]>,
  setActive: Dispatch<SetStateAction<number | null>>,
  active: number | null,
) {
  const newChat = async () => {
    try {
      const c = await tutorApi.createConversation({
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
      await tutorApi.deleteConversation(id)
      if (active === id) setActive(null)
      convs.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return { newChat, remove }
}
