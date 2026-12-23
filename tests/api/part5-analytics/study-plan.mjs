import { check } from '../lib/checks.mjs'
import { student, student2, ctx } from '../lib/users.mjs'

/** Study plan, exam readiness and the study assistant. */
export async function studyPlan() {
  const c = ctx.courseId
  const { term } = ctx

  let r = await student2.post('/me/study-plan', { examId: term.id, days: 7, minutesPerDay: 60, useAi: false })
  const plan = r.data
  check(
    'study plan for the term test: weak topic first, mock exam the day before',
    r.status === 201 &&
      plan.items.some((i) => i.activityType === 'MOCK_EXAM') &&
      plan.items[0].topicId === ctx.topic2,
    JSON.stringify(r.data).slice(0, 400),
  )
  r = await student2.put(`/me/study-plan/items/${plan.items[0].id}`, { status: 'DONE' })
  check('student ticks a plan task as done', r.status === 200 && r.data.items[0].status === 'DONE')
  r = await student.put(`/me/study-plan/items/${plan.items[0].id}`, { status: 'DONE' })
  check('SECURITY: another student cannot touch this plan (404)', r.status === 404)
  r = await student2.post('/me/study-plan', { courseId: c, days: 30, minutesPerDay: 60, useAi: false })
  check('plan length is limited (400)', r.status === 400)
  r = await student2.get(`/me/exam-readiness/${term.id}`)
  check(
    'exam readiness is a number 0-100 with a level and advice',
    r.status === 200 &&
      r.data.readiness >= 0 &&
      r.data.readiness <= 100 &&
      ['NOT_READY', 'ALMOST_READY', 'READY'].includes(r.data.level) &&
      r.data.advice.length > 0,
    JSON.stringify(r.data).slice(0, 300),
  )
  r = await student.get(`/me/exam-readiness/${term.id}`)
  check('SECURITY: readiness for an exam outside your courses (404)', r.status === 404)
  r = await student2.post('/me/assistant', { question: 'How am I doing and what should I focus on?' })
  check(
    "AI assistant answers about the student's own results",
    r.status === 200 && r.data.answer.length > 0 && r.data.basedOn.length > 0,
  )
}
