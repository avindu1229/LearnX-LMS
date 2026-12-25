import { check } from '../lib/checks.mjs'
import { student2, ctx } from '../lib/users.mjs'

/** The student answers, reloads and hands in the exam. */
export async function answerExam() {
  const { mcq, attempt, tf, fb, sa, exam } = ctx

  const correctOption = mcq.options.find((o) => o.isCorrect).id
  let r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, { optionId: 999999 })
  check('an option from another question is rejected (400)', r.status === 400)
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, {
    optionId: mcq.options.find((o) => !o.isCorrect).id,
  })
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, { optionId: correctOption })
  check('autosave works (answer changed once)', r.status === 200 && r.data.savedAt)
  await student2.put(`/attempts/${attempt.id}/answers/${tf.id}`, { text: 'FALSE', flagged: true })
  await student2.put(`/attempts/${attempt.id}/answers/${fb.id}`, { text: '  Newton. ' })
  await student2.put(`/attempts/${attempt.id}/answers/${sa.id}`, {
    text: 'Inertia means a body keeps moving or stays still unless a force acts, like a passenger in a braking bus.',
  })
  r = await student2.post(`/attempts/${attempt.id}/events`, {
    events: [
      { type: 'VIEW', questionId: mcq.id },
      { type: 'FOCUS_LOST' },
      { type: 'FOCUS_BACK' },
      { type: 'SUBMIT' },
    ],
  })
  check('browser events are recorded (only allowed types)', r.status === 204)
  r = await student2.get(`/attempts/${attempt.id}`)
  check(
    'reloading the exam keeps saved answers and flags',
    r.data.questions.find((x) => x.questionId === tf.id).flagged === true &&
      r.data.questions.find((x) => x.questionId === mcq.id).answer?.optionId === correctOption,
  )
  r = await student2.post(`/attempts/${attempt.id}/submit`)
  check('student submits the exam', r.status === 200 && r.data.status === 'SUBMITTED')
  r = await student2.put(`/attempts/${attempt.id}/answers/${mcq.id}`, { optionId: correctOption })
  check(
    'answers cannot change after submitting (409 attempt_closed)',
    r.status === 409 && r.data.code === 'attempt_closed',
  )
  r = await student2.post(`/exams/${exam.id}/attempts`)
  check('no attempts left (409)', r.status === 409)
  r = await student2.get('/me/results')
  check(
    'SECURITY: result is hidden until released',
    r.status === 200 && !r.data.some((x) => x.examId === exam.id),
  )
}
