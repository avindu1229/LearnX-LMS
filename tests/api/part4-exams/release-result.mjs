import { check } from '../lib/checks.mjs'
import { lecturer, student, student2, ctx } from '../lib/users.mjs'

/** The lecturer releases the result, and the student reads it. */
export async function releaseResult() {
  const { exam, attempt, sa } = ctx
  let r = await lecturer.post(`/exams/${exam.id}/results/verify`, {})
  check('result verified', r.data.verified === 1)
  r = await lecturer.post(`/exams/${exam.id}/results/release`, {})
  check('result released', r.data.released === 1)
  r = await student2.get('/me/results')
  const mine = r.data.find((x) => x.examId === exam.id)
  check(
    'student sees the released result (71.43%, passed)',
    Number(mine?.percentage) === 71.43 && mine?.passed === true,
    JSON.stringify(r.data),
  )
  r = await student2.get(`/me/results/${mine.id}`)
  check(
    'result detail shows correct answers and feedback after release',
    r.status === 200 &&
      r.data.questions.length === 4 &&
      r.data.questions.some((x) => x.correctAnswer) &&
      r.data.feedback === 'Well done.',
  )
  r = await student.get(`/me/results/${mine.id}`)
  check('SECURITY: another student cannot open this result (404)', r.status === 404)
  r = await lecturer.put(`/attempts/${attempt.id}/marks`, { marks: [{ questionId: sa.id, marksAwarded: 3 }] })
  check('marks cannot change after release (409)', r.status === 409)
}
