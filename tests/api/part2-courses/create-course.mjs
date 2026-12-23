import { check, part } from '../lib/checks.mjs'
import { admin, lecturer, ctx, run } from '../lib/users.mjs'

/** The admin makes a subject; the lecturer makes a course with topics. */
export async function createCourse() {
  part('Part 2 · Courses and content (M2)')
  let r = await admin.post('/admin/subjects', { name: `Physics ${run}`, description: 'O/L Physics' })
  check('admin creates a subject', r.status === 201)
  ctx.subjectId = r.data.id
  r = await admin.post('/admin/subjects', { name: `physics ${run}` })
  check('duplicate subject name is rejected (409)', r.status === 409)

  r = await lecturer.post('/courses', {
    subjectId: ctx.subjectId,
    courseCode: `PHY-${run}`,
    title: 'Grade 11 Physics',
    description: 'Forces and motion',
    grade: 11,
    priceLkr: 2000,
  })
  check('lecturer creates a course (DRAFT)', r.status === 201 && r.data.status === 'DRAFT' && r.data.isOwner)
  ctx.courseId = r.data.id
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
