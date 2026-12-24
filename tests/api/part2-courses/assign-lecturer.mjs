import { check } from '../lib/checks.mjs'
import { admin, lecturer, lecturer2, ctx } from '../lib/users.mjs'

/** Puts lecturer 1 into the test course for one grade, and gives the answer. */
export const assign = async (grade, classes = ['MAIN']) => {
  const me = (await lecturer.get('/auth/me')).data
  return admin.post('/admin/courses', { subjectId: ctx.subjectId, lecturerId: me.id, grade, classes })
}

/** Only an admin decides who teaches a course, and which classes the lecturer has. */
export async function assignLecturer() {
  let r = await admin.get('/admin/lecturer-options')
  const me = (await lecturer.get('/auth/me')).data
  check('admin sees the lecturers to choose from', r.status === 200 && r.data.some((l) => l.id === me.id))

  const body = { subjectId: ctx.subjectId, lecturerId: me.id, grade: 12, classes: ['MAIN', 'PAPER'] }
  r = await lecturer.post('/admin/courses', body)
  check('SECURITY: a lecturer cannot join a course alone (403)', r.status === 403)
  r = await admin.post('/admin/courses', { ...body, lecturerId: 999999 })
  check('the chosen lecturer must exist (400)', r.status === 400)
  r = await admin.post('/admin/courses', { ...body, grade: 20 })
  check('grade 20 is not allowed (400)', r.status === 400)
  r = await admin.post('/admin/courses', { ...body, classes: [] })
  check('at least one class is needed (400)', r.status === 400)
  r = await admin.post('/admin/courses', body)
  check('admin assigns a lecturer', r.status === 201 && r.data.lecturer.id === me.id)
  check('it starts as a draft with its grade', r.data.status === 'DRAFT' && r.data.grade === 12)
  const id = r.data.id
  r = await admin.post('/admin/courses', body)
  check('the same lecturer and grade twice is refused (409)', r.status === 409)
  r = await lecturer.get(`/courses/${id}/packages`)
  check('the chosen classes are ready', r.data?.map((p) => p.name).join() === 'Theory class,Paper class')
  r = await lecturer2.get(`/courses/${id}`)
  check('another lecturer cannot open it (404)', r.status === 404)

  const other = (await lecturer2.get('/auth/me')).data
  r = await admin.post('/admin/courses', { ...body, lecturerId: other.id })
  check('one course can have two lecturers', r.status === 201 && r.data.courseCode !== undefined)
  await editAndRemove(id)
}

/** The admin edits the details, and removes a lecturer who has not started. */
async function editAndRemove(id) {
  const url = `/admin/courses/${id}`
  const details = { courseCode: `EDIT-${id}`, title: 'A/L Physics', grade: 12 }
  let r = await lecturer.put(url, details)
  check('SECURITY: a lecturer cannot edit the course (403)', r.status === 403)
  r = await admin.put(url, details)
  check('admin edits the course', r.status === 200 && r.data.title === 'A/L Physics')
  r = await admin.put(url, { ...details, courseCode: 'SCI-101' })
  check('a used course code is refused (409)', r.status === 409)
  r = await admin.del(`/admin/courses/${ctx.courseId}`)
  check('a lecturer with topics cannot be removed (409)', r.status === 409)
  r = await admin.del(url)
  check('admin removes a lecturer who has not started', r.status === 204)
}
