import { part } from '../lib/checks.mjs'
import { lecturer, ctx } from '../lib/users.mjs'

/** A second exam goes badly, so topic 2 becomes weak. */
export async function secondExam() {
  part('Part 5 · Analytics, recommendations, study plans and readiness (M4)')
  const c = ctx.courseId
  // A second released exam on topic 2 where student2 does badly, so topic 2 becomes WEAK.
  const mk = async (body) =>
    (
      await lecturer.post(`/courses/${c}/questions`, {
        topicId: ctx.topic2,
        difficulty: 'MEDIUM',
        language: 'EN',
        marks: 2,
        ...body,
      })
    ).data
  const q1 = await mk({
    type: 'MCQ',
    text: 'Momentum is mass times ...',
    options: [
      { text: 'velocity', isCorrect: true },
      { text: 'time', isCorrect: false },
    ],
  })
  ctx.q1 = q1
  const q2 = await mk({ type: 'TRUE_FALSE', text: 'Momentum is a scalar.', correctAnswer: 'FALSE' })
  ctx.q2 = q2
  await lecturer.post(`/courses/${c}/questions/bulk-status`, {
    questionIds: [q1.id, q2.id],
    status: 'APPROVED',
  })
  let r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Quiz 2: Momentum',
    examType: 'QUIZ',
    durationMinutes: 5,
    allowedAttempts: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
    passPercentage: 50,
  })
  const quiz2 = r.data
  ctx.quiz2 = quiz2
  await lecturer.put(`/exams/${quiz2.id}/questions`, {
    questions: [{ questionId: q1.id }, { questionId: q2.id }],
  })
  await lecturer.post(`/exams/${quiz2.id}/schedule`, {
    startsAt: new Date(Date.now() + 2500).toISOString(),
    endsAt: new Date(Date.now() + 900000).toISOString(),
  })
  // An upcoming exam in 3 days on topic 2 (for readiness, plan and HIGH priority).
  r = await lecturer.post(`/courses/${c}/exams`, {
    title: 'Term test',
    examType: 'MIDTERM',
    durationMinutes: 60,
    allowedAttempts: 1,
    shuffleQuestions: true,
    shuffleOptions: true,
    passPercentage: 50,
  })
  const term = r.data
  ctx.term = term
  await lecturer.put(`/exams/${term.id}/questions`, {
    questions: [{ questionId: q1.id }, { questionId: ctx.mcq.id }],
  })
  const in3 = Date.now() + 3 * 86400000
  await lecturer.post(`/exams/${term.id}/schedule`, {
    startsAt: new Date(in3).toISOString(),
    endsAt: new Date(in3 + 7200000).toISOString(),
  })
}
