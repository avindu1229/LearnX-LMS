import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, student2, ctx } from '../lib/users.mjs'

/** Wrong questions are refused; AI drafts and versions are checked. */
export async function reviewQuestions() {
  const c = ctx.courseId
  const { q, mcq, tf, fb, sa } = ctx
  let r = await q({
    type: 'MCQ',
    marks: 1,
    text: 'Bad question',
    options: [
      { text: 'A', isCorrect: true },
      { text: 'B', isCorrect: true },
    ],
  })
  check('an MCQ with two correct answers is rejected (400)', r.status === 400)
  r = await lecturer2.get(`/courses/${c}/questions`)
  check('SECURITY: another lecturer cannot see this question bank (404)', r.status === 404)
  r = await student2.get(`/courses/${c}/questions`)
  check('SECURITY: students cannot open the question bank (403)', r.status === 403)
  r = await lecturer.post(`/courses/${c}/questions/ai-generate`, {
    topicId: ctx.topic1,
    difficulty: 'MEDIUM',
    count: 3,
    language: 'EN',
  })
  check(
    'AI drafts questions, all saved as DRAFT for review',
    r.status === 201 &&
      r.data.questions.length > 0 &&
      r.data.questions.every((x) => x.status === 'DRAFT' && x.source === 'AI'),
    JSON.stringify(r.data).slice(0, 300),
  )
  const aiDraft = r.data.questions?.[0]
  ctx.aiDraft = aiDraft
  r = await lecturer.post(`/courses/${c}/questions/bulk-status`, {
    questionIds: [mcq.id, tf.id, fb.id, sa.id],
    status: 'APPROVED',
  })
  check('lecturer approves the four questions', r.status === 200 && r.data.updated === 4)
  r = await lecturer.put(`/questions/${tf.id}`, {
    topicId: ctx.topic1,
    type: 'TRUE_FALSE',
    difficulty: 'EASY',
    marks: 1,
    language: 'EN',
    text: 'Every action has an equal and opposite reaction (Newton 3).',
    correctAnswer: 'TRUE',
  })
  check(
    'editing keeps a version and sends the question back to DRAFT',
    r.status === 200 && r.data.version === 2 && r.data.status === 'DRAFT',
  )
  await lecturer.post(`/questions/${tf.id}/status`, { status: 'APPROVED' })
  r = await lecturer.get(`/questions/${tf.id}/versions`)
  check('version history is kept', r.status === 200 && r.data.length === 1)
}
