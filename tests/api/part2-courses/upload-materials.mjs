import { check } from '../lib/checks.mjs'
import { makePdf } from '../lib/make-pdf.mjs'
import { lecturer, ctx } from '../lib/users.mjs'

/** The lecturer uploads a PDF, writes a note and publishes the course. */
export async function uploadMaterials() {
  const form = new FormData()
  form.set('topicId', ctx.topic1)
  form.set('title', 'Newton laws (PDF)')
  form.set('language', 'EN')
  form.set('publish', 'true')
  form.set(
    'file',
    makePdf([
      'Newton first law: an object stays at rest unless a force acts on it.',
      'Newton second law: force equals mass times acceleration, F = m a.',
      'Newton third law: every action has an equal and opposite reaction.',
    ]),
    'newton.pdf',
  )
  let r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, form)
  check(
    'lecturer uploads a PDF; its text is read for the AI',
    r.status === 201 && r.data.textStatus === 'INDEXED',
    JSON.stringify(r.data),
  )
  ctx.pdfMaterial = r.data.id

  const note = new FormData()
  note.set('topicId', ctx.topic2)
  note.set('title', 'Speed and velocity')
  note.set('language', 'BI')
  note.set('publish', 'false')
  note.set(
    'text',
    'Speed is distance divided by time. Velocity is speed in a given direction. Acceleration is the change of velocity per second.',
  )
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, note)
  check(
    'lecturer writes a draft note',
    r.status === 201 && r.data.status === 'DRAFT' && r.data.kind === 'NOTE',
  )
  ctx.noteMaterial = r.data.id

  const bad = new FormData()
  bad.set('topicId', ctx.topic1)
  bad.set('title', 'Fake PDF')
  bad.set('file', new Blob(['MZ this is an exe']), 'virus.pdf')
  r = await lecturer.upload(`/courses/${ctx.courseId}/materials`, bad)
  check('SECURITY: a file whose content is not a real PDF is rejected (415)', r.status === 415)

  r = await lecturer.post(`/courses/${ctx.courseId}/status`, { status: 'PUBLISHED' })
  check('lecturer publishes the course', r.status === 200 && r.data.status === 'PUBLISHED')
}
