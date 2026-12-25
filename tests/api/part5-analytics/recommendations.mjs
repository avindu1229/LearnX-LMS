import { check } from '../lib/checks.mjs'
import { student, student2, ctx } from '../lib/users.mjs'

/** LearnX tells the student what to study next. */
export async function recommendations() {
  let r = await student2.get('/me/recommendations')
  const revise = r.data?.find((x) => x.topicId === ctx.topic2 && x.type === 'REVISE')
  check(
    'recommendation to revise the weak topic, HIGH priority (exam soon)',
    r.status === 200 && revise?.priority === 'HIGH',
    JSON.stringify(r.data),
  )
  r = await student2.get('/me/next-action')
  check(
    '"What should I study now?" points to the weak topic',
    r.status === 200 && r.data.action?.topicId === ctx.topic2 && r.data.action.steps.length === 4,
  )
  r = await student.post(`/me/recommendations/${revise.id}/status`, { status: 'DONE' })
  check('SECURITY: another student cannot change this recommendation (404)', r.status === 404)
  r = await student2.post(`/me/recommendations/${revise.id}/status`, { status: 'DONE' })
  check('student marks a recommendation as done', r.status === 200 && r.data.status === 'DONE')
  r = await student2.post(`/me/recommendations/${revise.id}/status`, { status: 'DONE' })
  check('a closed recommendation cannot change again (409)', r.status === 409)

  // The topic is still WEAK, but there is no new result yet: the same advice must not come back (+5 XP each time).
  r = await student2.get('/me/recommendations')
  check(
    'a done recommendation does not come back before a new result',
    r.status === 200 && !r.data.some((x) => x.topicId === ctx.topic2 && x.type === 'REVISE'),
    JSON.stringify(r.data),
  )
  const easy = r.data?.find((x) => x.topicId === ctx.topic2 && x.type === 'PRACTICE_EASY')
  check('the other advice for the weak topic is still there', !!easy)
  await student2.post(`/me/recommendations/${easy.id}/status`, { status: 'DISMISSED' })
  r = await student2.get('/me/recommendations')
  check(
    'a hidden recommendation ("Not now") does not come back either',
    r.status === 200 && !r.data.some((x) => x.topicId === ctx.topic2),
    JSON.stringify(r.data),
  )
}
