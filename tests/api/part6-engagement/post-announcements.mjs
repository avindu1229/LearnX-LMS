import { check } from '../lib/checks.mjs'
import { admin, lecturer, lecturer2, ctx } from '../lib/users.mjs'

/** Who may post an announcement, and where. */
export async function postAnnouncements() {
  const c = ctx.courseId

  let r = await lecturer.post('/announcements', {
    courseId: c,
    title: 'Lab session moved',
    content: 'The Thursday lab moves to Friday 2 pm.',
    priority: 'IMPORTANT',
    sendEmail: false,
  })
  check('lecturer posts a course announcement', r.status === 201 && r.data.canEdit === true)
  const ann = r.data
  ctx.ann = ann
  r = await lecturer2.post('/announcements', {
    courseId: c,
    title: 'Hack',
    content: 'Not my course',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check("SECURITY: a lecturer cannot post to another lecturer's course (404)", r.status === 404)
  r = await lecturer.post('/announcements', {
    title: 'Everyone',
    content: 'Platform message',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('only admins post to the whole platform (400 for lecturers)', r.status === 400)
  r = await admin.post('/announcements', {
    title: 'Holiday notice',
    content: 'LearnX will be in maintenance on Sunday morning.',
    priority: 'NORMAL',
    sendEmail: false,
  })
  check('admin posts a platform announcement', r.status === 201 && r.data.courseId === null)
  const platform = r.data
  ctx.platform = platform
}
