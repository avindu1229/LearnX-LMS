import { check } from '../lib/checks.mjs'
import { admin, lecturer, student2, ctx, run } from '../lib/users.mjs'

/** The student reads the materials; the lecturer sees the class. */
export async function useMaterials() {
  let r = await student2.get(`/courses/${ctx.courseId}/materials`)
  check(
    'student sees only PUBLISHED materials',
    r.status === 200 && r.data.length === 1 && r.data[0].id === ctx.pdfMaterial,
  )
  r = await student2.get(`/materials/${ctx.noteMaterial}`)
  check('SECURITY: student cannot open a draft material (404)', r.status === 404)
  r = await student2.get(`/materials/${ctx.pdfMaterial}/download`)
  check(
    'student downloads the PDF (inline, nosniff)',
    r.status === 200 &&
      (r.headers.get('content-disposition') ?? '').startsWith('inline') &&
      r.headers.get('x-content-type-options') === 'nosniff',
  )
  r = await student2.post(`/materials/${ctx.pdfMaterial}/complete`)
  check('student marks the material done', r.status === 204)
  r = await student2.get('/me/learning/continue')
  check(
    'continue learning shows it with 100% progress',
    r.status === 200 && r.data[0]?.materialId === ctx.pdfMaterial && r.data[0].progress === 100,
  )
  r = await lecturer.put(`/materials/${ctx.noteMaterial}`, {
    title: 'Speed and velocity',
    topicId: ctx.topic2,
    language: 'BI',
    status: 'PUBLISHED',
  })
  check('lecturer publishes the note later', r.status === 200 && r.data.status === 'PUBLISHED')
  r = await student2.get('/notifications')
  check(
    'student was notified about new material',
    r.data.items.some((n) => n.message.includes('Speed and velocity')),
  )
  r = await lecturer.get(`/courses/${ctx.courseId}/students`)
  check(
    'lecturer sees the student list (no emails)',
    r.status === 200 && r.data.total === 1 && !JSON.stringify(r.data).includes('@'),
  )
  r = await student2.get(`/courses/${ctx.courseId}/students`)
  check('SECURITY: a student cannot list classmates (403)', r.status === 403)
  r = await admin.get(`/admin/courses?search=PHY-${run}`)
  check('admin finds the course in all courses', r.status === 200 && r.data.total === 1)
  r = await lecturer.del(`/topics/${ctx.topic1}`)
  check(
    'a topic with materials cannot be deleted, and the message says why (409)',
    r.status === 409 && /\d+ lessons? in this month/.test(r.data.message ?? JSON.stringify(r.data)),
    JSON.stringify(r.data),
  )
}
