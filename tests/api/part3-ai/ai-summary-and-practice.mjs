import { check } from '../lib/checks.mjs'
import { student, student2, ctx } from '../lib/users.mjs'

/** AI summaries, and practice questions marked by the server. */
export async function aiSummaryAndPractice() {
  let r = await student2.post('/ai/summary', {
    courseId: ctx.courseId,
    materialId: ctx.pdfMaterial,
    length: 'SHORT',
    language: 'EN',
  })
  check('AI summary of a material', r.status === 200 && r.data.summary.length > 0 && r.data.cached === false)
  r = await student2.post('/ai/summary', {
    courseId: ctx.courseId,
    materialId: ctx.pdfMaterial,
    length: 'SHORT',
    language: 'EN',
  })
  check('the same summary is served from the cache', r.status === 200 && r.data.cached === true)

  r = await student2.post('/ai/practice', {
    courseId: ctx.courseId,
    topicId: ctx.topic1,
    questionType: 'MCQ',
    difficulty: 'EASY',
    count: 3,
    language: 'EN',
  })
  check('AI practice set is created', r.status === 201 && r.data.questions.length > 0)
  check(
    'SECURITY: practice answers are hidden before checking',
    r.data.questions.every((q) => q.correctAnswer === null && q.isCorrect === null),
  )
  const set = r.data
  const answers = set.questions.map((q) =>
    q.type === 'MCQ'
      ? { questionId: q.id, optionId: 2 }
      : q.type === 'TRUE_FALSE'
        ? { questionId: q.id, text: 'TRUE' }
        : { questionId: q.id, text: 'chlorophyll' },
  )
  r = await student2.post(`/ai/practice/${set.id}/check`, { answers })
  check(
    'practice is marked by the server',
    r.status === 200 && r.data.total === set.questions.length && typeof r.data.score === 'number',
  )
  r = await student2.post(`/ai/practice/${set.id}/check`, { answers })
  check('a practice set can only be checked once (409)', r.status === 409)
  r = await student.get(`/ai/practice/${set.id}`)
  check('SECURITY: another student cannot see this practice set (404)', r.status === 404)
}
