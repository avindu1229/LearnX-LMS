import { check, part } from '../lib/checks.mjs'
import { student, student2, ctx } from '../lib/users.mjs'

/** Notifications and what the student wants to receive. */
export async function notifications() {
  part('Part 6 · Notifications, announcements, XP and badges, course payments (M5)')
  const c = ctx.courseId
  let r = await student2.get('/notifications?category=RESULT')
  check(
    'notifications have categories and can be filtered',
    r.status === 200 && r.data.items.length > 0 && r.data.items.every((n) => n.category === 'RESULT'),
  )
  const resultNote = r.data.items[0]
  r = await student2.get('/notifications/unread-count')
  check('unread count for the bell', r.status === 200 && r.data.unread > 0)
  r = await student.del(`/notifications/${resultNote.id}`)
  check("SECURITY: cannot delete someone else's notification (404)", r.status === 404)
  r = await student2.del(`/notifications/${resultNote.id}`)
  check('owner deletes a notification', r.status === 204)
  r = await student2.post('/notifications/read-all', { category: 'EXAM' })
  check(
    'mark one category as read',
    r.status === 204 &&
      (await student2.get('/notifications?category=EXAM&unreadOnly=true')).data.items.length === 0,
  )
  r = await student2.get('/notifications/preferences')
  check(
    'preferences: SECURITY is always on (locked)',
    r.status === 200 && r.data.find((p) => p.category === 'SECURITY').locked === true,
  )
  r = await student2.put('/notifications/preferences', {
    preferences: [
      { category: 'ANNOUNCEMENT', inAppEnabled: false, emailEnabled: false },
      { category: 'SECURITY', inAppEnabled: false, emailEnabled: false },
    ],
  })
  check(
    'student turns off announcement notifications (SECURITY stays on)',
    r.status === 200 &&
      r.data.find((p) => p.category === 'ANNOUNCEMENT').inAppEnabled === false &&
      r.data.find((p) => p.category === 'SECURITY').inAppEnabled === true,
  )
}
