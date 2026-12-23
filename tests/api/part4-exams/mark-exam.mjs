import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, ctx } from '../lib/users.mjs'

/** The lecturer marks the written answer. */
export async function markExam() {
  const { exam, attempt, sa } = ctx

  let r = await lecturer.get(`/exams/${exam.id}/attempts`)
  const row = r.data?.find((x) => x.attemptId === attempt.id)
  check(
    'lecturer sees the attempt: auto score 3, one answer to mark',
    r.status === 200 && Number(row?.autoScore) === 3 && row?.pendingManual === 1,
    JSON.stringify(r.data),
  )
  r = await lecturer.get(`/attempts/${attempt.id}/marking`)
  check(
    'marking view shows the model answer and the student answer',
    r.status === 200 && r.data.answers.some((a) => a.modelAnswer && a.studentAnswer),
  )
  r = await lecturer.post(`/exams/${exam.id}/results/verify`, {})
  check(
    'cannot verify while marking is pending (skipped)',
    r.status === 200 && r.data.verified === 0 && r.data.skipped === 1,
  )
  r = await lecturer.put(`/attempts/${attempt.id}/marks`, { marks: [{ questionId: sa.id, marksAwarded: 5 }] })
  check('marks above the maximum are rejected (400)', r.status === 400)
  r = await lecturer2.put(`/attempts/${attempt.id}/marks`, {
    marks: [{ questionId: sa.id, marksAwarded: 2 }],
  })
  check('SECURITY: another lecturer cannot mark this attempt (404)', r.status === 404)
  r = await lecturer.put(`/attempts/${attempt.id}/marks`, {
    marks: [{ questionId: sa.id, marksAwarded: 2, feedback: 'Good example; define inertia more clearly.' }],
    overallFeedback: 'Well done.',
  })
  check(
    'lecturer marks the written answer: score 5 / 7',
    r.status === 200 && Number(r.data.score) === 5 && Number(r.data.totalMarks) === 7,
    JSON.stringify(r.data),
  )
}
