import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, student, student2, ctx } from '../lib/users.mjs'

/** Who can read, change and delete an announcement. */
export async function readAnnouncements() {
  const c = ctx.courseId
  const { ann, platform } = ctx
  let r = await student2.get('/announcements')
  check(
    'enrolled student sees the course and platform announcements',
    r.status === 200 &&
      r.data.items.some((a) => a.id === ann.id) &&
      r.data.items.some((a) => a.id === platform.id),
  )
  r = await student.get('/announcements')
  check(
    'SECURITY: a student outside the course sees only the platform one',
    r.status === 200 &&
      !r.data.items.some((a) => a.id === ann.id) &&
      r.data.items.some((a) => a.id === platform.id),
  )
  r = await student2.get('/notifications?category=ANNOUNCEMENT')
  check('preference respected: no announcement notification for student2', r.data.items.length === 0)
  r = await student.post('/announcements', {
    title: 'x',
    content: 'yyy',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('SECURITY: students cannot post announcements (403)', r.status === 403)
  r = await lecturer2.put(`/announcements/${ann.id}`, {
    courseId: c,
    title: 'Changed',
    content: 'Changed text',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('SECURITY: only the author can edit (404)', r.status === 404)
  r = await lecturer.del(`/announcements/${ann.id}`)
  check('author deletes the announcement', r.status === 204)
}
