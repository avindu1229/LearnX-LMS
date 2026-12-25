import { check } from '../lib/checks.mjs'
import { admin } from '../lib/users.mjs'

/** The "Hide after" date of an announcement. */
export async function hideAnnouncement() {
  const post = (expiresAt) =>
    admin.post('/announcements', {
      title: 'Short notice',
      content: 'Only for a short time.',
      priority: 'NORMAL',
      expiresAt,
      sendEmail: false,
    })
  const inOneMinute = new Date(Date.now() + 60_000).toISOString()
  let r = await post(inOneMinute)
  check('an announcement that hides later today is saved', r.status === 201)
  const id = r.data.id
  const yesterday = new Date(Date.now() - 86_400_000).toISOString()
  r = await post(yesterday)
  check('a hide date in the past gets a clear message (400)', r.status === 400)
  r = await admin.put(`/announcements/${id}`, {
    title: 'Short notice',
    content: 'Only for a short time.',
    priority: 'NORMAL',
    expiresAt: yesterday,
    sendEmail: false,
  })
  check('the same when it is changed (400)', r.status === 400)
  await admin.del(`/announcements/${id}`)
}
