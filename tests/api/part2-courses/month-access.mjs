import { check } from '../lib/checks.mjs'
import { admin, lecturer, student, student2, ctx } from '../lib/users.mjs'

/** Adds a published note to a topic and gives its id. */
async function addNote(course, topicId, text) {
  const form = new FormData()
  form.set('topicId', String(topicId))
  form.set('title', `Note ${topicId}`)
  form.set('text', text)
  form.set('language', 'EN')
  form.set('publish', 'true')
  return (await lecturer.upload(`/courses/${course}/materials`, form)).data.id
}

/** A student with only May can open May, and nothing else. */
export async function monthAccess() {
  const { course, main, welcome, may, december, mayPaper } = ctx.months
  const mayNote = await addNote(course, may, 'An atom has protons and electrons.')
  const decemberNote = await addNote(course, december, 'A wave carries energy. The word zebrawave is here.')
  await lecturer.post(`/courses/${course}/status`, { status: 'PUBLISHED' })

  const month = { studentId: student.user.id, packageId: main, period: '2026-05' }
  let r = await student2.post('/admin/month-access', month)
  check('SECURITY: a student cannot open a month (403)', r.status === 403)
  r = await student.get(`/courses/${course}`)
  check('the course is closed before a month is open (404)', r.status === 404)
  r = await admin.post('/admin/month-access', month)
  check('admin opens May for the student', r.status === 201)
  r = await admin.post('/admin/month-access', month)
  check('opening the same month twice is fine', r.status === 201)

  r = await student.get(`/courses/${course}`)
  const open = r.data?.topics?.filter((t) => t.isOpen).map((t) => t.id)
  check(
    'only May of the main class, and topics without a month, are open',
    open?.length === 2 && open.includes(may) && open.includes(welcome) && !open.includes(mayPaper),
  )
  r = await student.get(`/materials/${mayNote}`)
  check('the student reads the May note', r.status === 200)
  r = await student.get(`/materials/${decemberNote}`)
  check('SECURITY: the December note is closed (404)', r.status === 404)
  r = await student.get(`/courses/${course}/materials`)
  check('the list shows only open materials', r.data?.length === 1 && r.data[0].id === mayNote)
  r = await student.post('/ai/summary', { courseId: course, topicId: december, length: 'SHORT', language: 'EN' })
  check('SECURITY: no AI summary of a closed month (404)', r.status === 404)
  ctx.months.decemberNote = decemberNote
}

/** The whole course is open for a student that the admin enrols. */
export async function wholeCourse() {
  const { course, main, decemberNote } = ctx.months
  await admin.post('/admin/enrollments', { studentId: student2.user.id, courseId: course })
  await admin.post('/admin/month-access', { studentId: student2.user.id, packageId: main, period: '2026-05' })
  const r = await student2.get(`/materials/${decemberNote}`)
  check('one more month never takes the whole course away', r.status === 200)
}
