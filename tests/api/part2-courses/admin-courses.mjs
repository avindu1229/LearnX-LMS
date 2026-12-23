import { check } from '../lib/checks.mjs'
import { adminNewCourse } from './admin-new-course.mjs'
import { admin, lecturer, lecturer2, student2, ctx } from '../lib/users.mjs'

/** An admin can look at a course and hide it, but not change it. */
export async function adminCourses() {
  const course = `/courses/${ctx.courseId}`
  await adminNewCourse()
  let r = await admin.get(course)
  check('admin looks inside a course', r.status === 200)
  r = await admin.post(`${course}/topics`, { name: 'From the admin' })
  check('admin cannot add a topic (403)', r.status === 403)
  r = await admin.put(`/materials/${ctx.noteMaterial}`, {
    title: 'x',
    topicId: ctx.topic2,
    language: 'EN',
    status: 'DRAFT',
  })
  check('admin cannot change a material (403)', r.status === 403)
  r = await admin.post(`${course}/status`, { status: 'ARCHIVED' })
  check('admin cannot archive a course (403)', r.status === 403)
  r = await admin.post(`${course}/pricing`, { period: '2030-01', price: 100 })
  check('admin cannot change prices (403)', r.status === 403)
  r = await admin.get('/admin/courses/overview')
  check('admin sees the course numbers', r.status === 200 && r.data.totals.published >= 1)

  const hide = `/admin${course}/hide`
  r = await lecturer2.post(hide, { reason: 'I do not like it' })
  check('SECURITY: a lecturer cannot hide a course (403)', r.status === 403)
  r = await admin.post(hide, { reason: '' })
  check('hiding needs a reason (400)', r.status === 400)
  r = await admin.post(hide, { reason: 'Wrong notes in topic 1' })
  check('admin hides the course', r.status === 204)
  r = await student2.get(course)
  check('a hidden course is closed for its students (404)', r.status === 404)
  r = await student2.get(`/materials/${ctx.pdfMaterial}/download`)
  check('files of a hidden course are closed too (404)', r.status === 404)
  r = await lecturer.get(course)
  check('the lecturer can read the reason', r.data?.hiddenReason === 'Wrong notes in topic 1')
  r = await lecturer.post(`${course}/status`, { status: 'PUBLISHED' })
  check('the lecturer cannot publish a hidden course (409)', r.status === 409)
  r = await admin.post(`/admin${course}/show`)
  check('admin shows the course again', r.status === 204)
  r = await student2.get(course)
  check('the student can open it again', r.status === 200 && r.data.hiddenReason === null)
}
