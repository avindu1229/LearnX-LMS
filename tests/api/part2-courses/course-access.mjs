import { check } from '../lib/checks.mjs'
import { admin, lecturer2, student, student2, ctx } from '../lib/users.mjs'

/** Only the right people can open the course. */
export async function courseAccess() {
  let r = await lecturer2.get(`/courses/${ctx.courseId}`)
  check('SECURITY: another lecturer cannot open this course (404)', r.status === 404)
  r = await lecturer2.post(`/courses/${ctx.courseId}/topics`, { name: 'Hack' })
  check('SECURITY: another lecturer cannot add topics (404)', r.status === 404)
  r = await student.get(`/courses/${ctx.courseId}`)
  check('SECURITY: a student who has not paid cannot open the course (404)', r.status === 404)
  r = await student.get(`/materials/${ctx.pdfMaterial}/download`)
  check('SECURITY: a student who has not paid cannot download the file (404)', r.status === 404)

  // Admin enrols student2 directly (scholarship) — student 1 will pay in Part 6.
  r = await admin.post('/admin/enrollments', { studentId: student2.user.id, courseId: ctx.courseId })
  check('admin enrols a student by hand', r.status === 201)
  r = await student2.get(`/courses/${ctx.courseId}`)
  check('enrolled student opens the course', r.status === 200 && r.data.enrollmentStatus === 'ACTIVE')
}
