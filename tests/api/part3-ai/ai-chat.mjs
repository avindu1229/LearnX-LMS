import { check, part } from '../lib/checks.mjs'
import { admin, student, student2, ctx } from '../lib/users.mjs'

/** The student asks the AI about the course. */
export async function aiChat() {
  part('Part 3 · AI learning (M2)')
  let r = await student2.post('/ai/conversations', { mode: 'COURSE', courseId: ctx.courseId, language: 'EN' })
  check('student starts an Ask My Course chat', r.status === 201)
  const conv = r.data.id
  r = await student2.post(`/ai/conversations/${conv}/messages`, {
    content: 'What is Newton second law about force and acceleration?',
  })
  check(
    'answer comes from the course PDF with sources',
    r.status === 200 &&
      r.data.assistantMessage.sources.length > 0 &&
      r.data.assistantMessage.sources[0].materialId === ctx.pdfMaterial,
    JSON.stringify(r.data).slice(0, 300),
  )
  r = await student2.post(`/ai/conversations/${conv}/messages`, { content: 'zzqx unrelated gibberish' })
  check(
    'no match: says it is not in the materials (no sources)',
    r.status === 200 &&
      r.data.assistantMessage.sources.length === 0 &&
      r.data.assistantMessage.content.includes("couldn't find"),
  )
  r = await student.get(`/ai/conversations/${conv}`)
  check('SECURITY: another student cannot read this chat (404)', r.status === 404)
  r = await admin.get(`/ai/conversations/${conv}`)
  check('SECURITY: even an admin cannot read a student chat (404)', r.status === 404)
  r = await student.post('/ai/conversations', { mode: 'COURSE', courseId: ctx.courseId, language: 'EN' })
  check('SECURITY: a student cannot open an AI chat for a course they are not in (404)', r.status === 404)
  r = await student2.post('/ai/conversations', { mode: 'TUTOR', language: 'SI' })
  r = await student2.post(`/ai/conversations/${r.data.id}/messages`, {
    content: 'Explain photosynthesis simply',
  })
  check(
    'AI tutor answers a general question',
    r.status === 200 && r.data.assistantMessage.content.length > 10,
  )
  r = await student2.get('/ai/usage')
  check(
    "AI usage counts today's questions",
    r.status === 200 && r.data.usedToday >= 3 && r.data.dailyLimit > 0,
  )
  r = await admin.get('/admin/ai/status')
  check(
    'admin AI status shows provider, never the key',
    r.status === 200 && r.data.provider && !JSON.stringify(r.data).toLowerCase().includes('key'),
  )
}
