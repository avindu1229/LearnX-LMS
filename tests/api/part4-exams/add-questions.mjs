import { check, part } from '../lib/checks.mjs'
import { lecturer, ctx } from '../lib/users.mjs'

/** The lecturer writes one question of every type. */
export async function addQuestions() {
  part('Part 4 · Question bank, exams, marking and results (M3)')
  const c = ctx.courseId
  const q = (body) =>
    lecturer.post(`/courses/${c}/questions`, {
      topicId: ctx.topic1,
      difficulty: 'EASY',
      language: 'EN',
      ...body,
    })
  ctx.q = q
  let r = await q({
    type: 'MCQ',
    marks: 2,
    text: 'Which law says F = m × a?',
    options: [
      { text: 'First law', isCorrect: false },
      { text: 'Second law', isCorrect: true },
      { text: 'Third law', isCorrect: false },
    ],
  })
  check(
    'lecturer adds an MCQ question (DRAFT)',
    r.status === 201 && r.data.status === 'DRAFT' && r.data.options.length === 3,
    JSON.stringify(r.data),
  )
  const mcq = r.data
  ctx.mcq = mcq
  r = await q({
    type: 'TRUE_FALSE',
    marks: 1,
    text: 'Every action has an equal and opposite reaction.',
    correctAnswer: 'TRUE',
  })
  const tf = r.data
  ctx.tf = tf
  r = await q({
    type: 'FILL_BLANK',
    marks: 1,
    text: 'The unit of force is the ____.',
    acceptedAnswers: ['newton', 'N'],
  })
  const fb = r.data
  ctx.fb = fb
  r = await q({
    type: 'SHORT_ANSWER',
    marks: 3,
    text: 'Explain inertia with an example.',
    modelAnswer:
      'Objects keep their state of motion unless a force acts. Example: passengers lurch forward when a bus brakes.',
  })
  check(
    'true/false, fill-the-blank and short-answer questions are added',
    tf?.id && fb?.id && r.status === 201,
  )
  const sa = r.data
  ctx.sa = sa
}
