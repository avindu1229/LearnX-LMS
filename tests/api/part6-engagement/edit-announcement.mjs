import { check } from '../lib/checks.mjs'
import { admin, lecturer, student, ctx, run } from '../lib/users.mjs'

/** An admin changes and deletes an announcement: the notifications of the readers follow. */
export async function editAnnouncement() {
  const text = { title: `Edit test ${run}`, content: 'First text', priority: 'NORMAL', sendEmail: false }
  /** How many notifications this user has about this announcement. */
  const count = async (user, id) => {
    const { items } = (await user.get('/notifications?category=ANNOUNCEMENT&pageSize=50')).data
    return items.filter((n) => n.referenceId === id).length
  }
  const { id } = (await admin.post('/announcements', text)).data
  const unread = (await student.get('/notifications/unread-count')).data.unread

  await admin.put(`/announcements/${id}`, { ...text, content: 'Second text' })
  check('a changed announcement notifies the student', (await count(student, id)) === 2)
  check('and the lecturer', (await count(lecturer, id)) === 2)
  check(
    'the number on the bell goes up',
    (await student.get('/notifications/unread-count')).data.unread === unread + 1,
  )
  await admin.put(`/announcements/${id}`, { ...text, content: 'Second text' })
  check('saving without a change sends nothing', (await count(student, id)) === 2)
  check('the admin who changed it gets nothing', (await count(admin, id)) === 0)

  const before = (await student.get('/notifications/unread-count')).data.unread
  await admin.del(`/announcements/${id}`)
  check(
    'a deleted announcement takes its notifications with it',
    (await count(student, id)) === 0 && (await count(lecturer, id)) === 0,
  )
  check(
    'and the number on the bell goes down',
    (await student.get('/notifications/unread-count')).data.unread === before - 2,
  )

  const course = { ...text, courseId: ctx.courseId }
  const second = (await lecturer.post('/announcements', course)).data
  await admin.put(`/announcements/${second.id}`, { ...course, title: `${text.title} new` })
  check('an admin changes a course announcement: its lecturer is told', (await count(lecturer, second.id)) === 1)
  check('SECURITY: a student outside the course is not told', (await count(student, second.id)) === 0)
  await admin.del(`/announcements/${second.id}`)
}
