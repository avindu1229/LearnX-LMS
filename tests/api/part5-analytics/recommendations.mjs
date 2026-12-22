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
}
