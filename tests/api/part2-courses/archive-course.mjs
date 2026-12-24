import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, student2, ctx } from '../lib/users.mjs'

/** A lecturer archives a course, finds it again in the archived list, and puts it back. */
export async function archiveCourse() {
  const course = `/courses/${ctx.courseId}`
  const has = (list) => list.data?.some((c) => c.id === ctx.courseId)
  let r = await lecturer.post(`${course}/status`, { status: 'ARCHIVED' })
  check('lecturer archives a course', r.status === 200)
  check('an archived course leaves my courses', !has(await lecturer.get('/courses/mine')))
  check('it is in the archived list', has(await lecturer.get('/courses/mine/archived')))
  check('SECURITY: another lecturer does not see it', !has(await lecturer2.get('/courses/mine/archived')))
  r = await student2.get('/courses/mine/archived')
  check('SECURITY: a student has no archived list (403)', r.status === 403)
  r = await lecturer.post(`${course}/status`, { status: 'PUBLISHED' })
  check('lecturer puts the course back', r.data?.status === 'PUBLISHED')
  check('the archived list is empty again', !has(await lecturer.get('/courses/mine/archived')))
}
