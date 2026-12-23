import { check } from '../lib/checks.mjs'
import { admin, lecturer, lecturer2, ctx, run } from '../lib/users.mjs'

/** An admin opens a course for a lecturer. The lecturer owns it. */
export async function adminNewCourse() {
  let r = await admin.get('/admin/lecturer-options')
  const me = (await lecturer.get('/auth/me')).data
  check('admin sees the lecturers to choose from', r.status === 200 && r.data.some((l) => l.id === me.id))

  const course = {
    subjectId: ctx.subjectId,
    courseCode: `NEW-${run}`,
    title: 'Grade 12 Physics',
    grade: 12,
    priceLkr: 1500,
  }
  const body = { lecturerId: me.id, course }
  r = await lecturer2.post('/admin/courses', body)
  check('SECURITY: a lecturer cannot open a course for others (403)', r.status === 403)
  r = await admin.post('/admin/courses', { ...body, lecturerId: 999999 })
  check('the chosen lecturer must exist (400)', r.status === 400)
  r = await admin.post('/admin/courses', { ...body, course: { ...course, grade: 20 } })
  check('grade 20 is not allowed (400)', r.status === 400)
  r = await admin.post('/admin/courses', body)
  check('admin opens a course for a lecturer', r.status === 201 && r.data.lecturer.id === me.id)
  check('it starts as a draft with its grade', r.data.status === 'DRAFT' && r.data.grade === 12)
  const id = r.data.id
  r = await admin.post('/admin/courses', body)
  check('the same course code is rejected (409)', r.status === 409)
  r = await lecturer.get(`/courses/${id}`)
  check('the lecturer owns the new course', r.data?.isOwner === true)
  r = await lecturer2.get(`/courses/${id}`)
  check('another lecturer cannot open it (404)', r.status === 404)
}
