import { check, part } from '../lib/checks.mjs'
import { admin, lecturer, ctx, run } from '../lib/users.mjs'
import { assign } from './assign-lecturer.mjs'

/** The admin makes a course and assigns the lecturer. The lecturer adds the topics. */
export async function createCourse() {
  part('Part 2 · Courses and content (M2)')
  let r = await admin.post('/admin/subjects', { name: `Physics ${run}`, description: 'O/L Physics' })
  check('admin creates a course', r.status === 201)
  ctx.subjectId = r.data.id
  r = await admin.post('/admin/subjects', { name: `physics ${run}` })
  check('the same course name twice is rejected (409)', r.status === 409)

  r = await lecturer.post('/admin/subjects', { name: `Hack ${run}` })
  check('SECURITY: a lecturer cannot create a course (403)', r.status === 403)
  r = await lecturer.post('/courses', { courseCode: 'HACK-1', title: 'Hack' })
  check('the old way for lecturers is closed', r.status === 404 || r.status === 405)

  r = await assign(11)
  check('admin assigns the lecturer (DRAFT)', r.status === 201 && r.data.status === 'DRAFT')
  ctx.courseId = r.data.id
  const details = { courseCode: `PHY-${run}`, title: 'Grade 11 Physics', grade: 11 }
  r = await admin.put(`/admin/courses/${ctx.courseId}`, details)
  check('admin chooses an own course code', r.data?.courseCode === `PHY-${run}`.toUpperCase())
  check('the course has its grade', r.data.grade === 11)
  r = await lecturer.post(`/courses/${ctx.courseId}/status`, { status: 'PUBLISHED' })
  check('cannot publish a course with no topics (409)', r.status === 409)
  r = await lecturer.post(`/courses/${ctx.courseId}/topics`, { name: 'Forces' })
  ctx.topic1 = r.data.id
  r = await lecturer.post(`/courses/${ctx.courseId}/topics`, { name: 'Motion' })
  ctx.topic2 = r.data.id
  check('lecturer adds two topics', !!ctx.topic1 && !!ctx.topic2)
  r = await lecturer.put(`/courses/${ctx.courseId}/topics/order`, { topicIds: [ctx.topic2, ctx.topic1] })
  check('lecturer reorders topics', r.status === 204)
  r = await lecturer.get(`/courses/${ctx.courseId}/topics`)
  check('new order is saved', r.data[0].id === ctx.topic2)
}
