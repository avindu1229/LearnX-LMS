import { check } from '../lib/checks.mjs'
import { lecturer, student, student2, ctx } from '../lib/users.mjs'

/** The question bank of a topic, and challenges between students. */
export async function challenges() {
  const topic = ctx.topic2
  const path = `/me/topics/${topic}/questions`
  const made = (
    await lecturer.post(`/courses/${ctx.courseId}/questions`, {
      topicId: topic, difficulty: 'EASY', language: 'EN', marks: 1, type: 'TRUE_FALSE',
      text: 'Bank: momentum has a direction.', correctAnswer: 'TRUE',
    })
  ).data
  await lecturer.post(`/courses/${ctx.courseId}/questions/bulk-status`, { questionIds: [made.id], status: 'APPROVED' })

  let r = await student2.get(path)
  const ids = r.data.questions.map((q) => q.id)
  check('question bank shows the questions of the topic', r.status === 200 && ids.includes(made.id))
  check('SECURITY: questions of a coming exam are not shown', !ids.includes(ctx.q1.id))
  check('SECURITY: the right answers are not sent', !/correct|rightAnswer|accepted/i.test(JSON.stringify(r.data)))

  const answers = r.data.questions.map((q) => ({
    questionId: q.id, optionId: q.options?.[0].id, text: q.type === 'MCQ' ? undefined : 'TRUE',
  }))
  r = await student2.post(`${path}/check`, { answers: answers.slice(1) })
  check('a question cannot be skipped (400)', r.status === 400)
  r = await student2.post(`${path}/check`, { answers })
  check(
    'the question bank marks the answers',
    r.status === 200 && r.data.total === ids.length && r.data.results.find((x) => x.questionId === made.id).isCorrect,
  )
  r = await student2.get('/me/marks')
  const mine = r.data.marks
  check(
    'all marks: quizzes or papers, and the new question bank score, the oldest first',
    r.status === 200 && mine.some((m) => m.kind === 'QUIZ' || m.kind === 'PAPER') &&
      mine.at(-1).kind === 'QUESTION_BANK',
    JSON.stringify(mine),
  )
  r = await student.get('/me/marks')
  check(
    'SECURITY: marks of another student are not shown',
    r.status === 200 && !r.data.marks.some((m) => m.courseId === ctx.courseId),
  )
  r = await lecturer.get('/me/marks')
  check('SECURITY: only students have this list (403)', r.status === 403)
  r = await student.get(path)
  check('SECURITY: no question bank outside your courses (404)', r.status === 404)

  r = await student2.post(`/me/topics/${topic}/challenges`)
  const id = r.data.id
  check('a student sends a challenge', r.status === 201 && id > 0)
  r = await student2.post(`/me/topics/${topic}/challenges`)
  check('only one challenge a day for each topic (409)', r.status === 409)
  r = await student2.get('/me/challenges')
  check('your own challenge is not in your list', r.status === 200 && r.data.every((c) => c.id !== id))
  r = await student.get(`/me/challenges/${id}`)
  check('SECURITY: a challenge of another course is hidden (404)', r.status === 404)
  r = await student.post(`/me/topics/${topic}/challenges`)
  check('SECURITY: no challenge outside your courses (404)', r.status === 404)
}
