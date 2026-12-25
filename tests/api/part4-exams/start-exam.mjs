import { check } from '../lib/checks.mjs'
import { student, student2, ctx } from '../lib/users.mjs'

/** The student starts the exam when it opens. */
export async function startExam() {
  const { exam } = ctx

  await new Promise((res) => setTimeout(res, 3500))
  let r = await student2.post(`/exams/${exam.id}/attempts`)
  check(
    'student starts the exam when it opens (201)',
    r.status === 201 && r.data.questions.length === 4,
    JSON.stringify(r.data),
  )
  const attempt = r.data
  ctx.attempt = attempt
  const text = JSON.stringify(attempt)
  check(
    'SECURITY: no correct answers are sent to the exam page',
    !/isCorrect|correctAnswer|acceptedAnswers|modelAnswer|explanation/.test(text),
  )
  check(
    'server timer: expiresAt = start + 1 minute',
    Math.abs(new Date(attempt.expiresAt) - new Date(attempt.startedAt) - 60000) < 2000,
  )
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check('starting again resumes the same attempt (200)', r.status === 200 && r.data.id === attempt.id)
  r = await student.get(`/attempts/${attempt.id}`)
  check('SECURITY: another student cannot open this attempt (404)', r.status === 404)
}
