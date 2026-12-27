import type { Dispatch, SetStateAction } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { type Announcement, announcementsApi } from '../api/announcementsApi'

/** What the author types. */
export type Draft = {
  courseId: number
  title: string
  content: string
  priority: string
  expiresAt: string
  sendEmail: boolean
}

/** Saves the announcement on the server. */
export function useSaveAnnouncement(
  setBusy: Dispatch<SetStateAction<boolean>>,
  courseId: number,
  v: Draft,
  initial: Announcement | undefined,
  onSaved: () => void,
) {
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const body = {
      courseId: courseId || null,
      title: v.title,
      content: v.content,
      priority: v.priority,
      // It is still shown on the chosen day, and hidden when that day ends.
      expiresAt: v.expiresAt ? new Date(`${v.expiresAt}T23:59:59`).toISOString() : null,
      // Only important and urgent announcements can go by email.
      sendEmail: v.sendEmail && v.priority !== 'NORMAL',
    }
    try {
      if (initial) await announcementsApi.updateAnnouncement(initial.id, body)
      else await announcementsApi.createAnnouncement(body)
      notify.success(initial ? 'Announcement updated' : 'Announcement published. The readers were notified.')
      onSaved()
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return { save }
}
