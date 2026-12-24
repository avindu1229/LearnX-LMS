import { check } from '../lib/checks.mjs'
import { student, student2, ctx } from '../lib/users.mjs'

/** The student sees their marks and topics. */
export async function studentProgress() {
  const c = ctx.courseId

  let r = await student2.get('/me/performance')
  check(
    'performance: 2 results, trend DECLINING (71% then 0%)',
    r.status === 200 && r.data.assessmentCount === 2 && r.data.trend === 'DECLINING',
    JSON.stringify(r.data),
  )
  r = await student2.get(`/me/topics?courseId=${c}`)
  check(
    'topics are ranked weakest first: topic 2 WEAK, topic 1 GOOD',
    r.status === 200 &&
      r.data[0].topicId === ctx.topic2 &&
      r.data[0].status === 'WEAK' &&
      r.data[1].status === 'GOOD',
    JSON.stringify(r.data),
  )
  r = await student2.get(`/me/topics/${ctx.topic2}`)
  check(
    'topic detail: mistakes, by difficulty and study resources',
    r.status === 200 &&
      r.data.recentMistakes.length === 2 &&
      r.data.byDifficulty.length > 0 &&
      Array.isArray(r.data.resources),
  )
  r = await student.get(`/me/topics/${ctx.topic2}`)
  check('SECURITY: a student not in the course cannot open topic analytics (404)', r.status === 404)
  r = await student.get('/me/performance')
  check(
    'a new student simply has no data yet (no errors)',
    r.status === 200 && r.data.assessmentCount === 0 && r.data.trend === 'NOT_ENOUGH_DATA',
  )
}
