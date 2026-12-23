import { check } from '../lib/checks.mjs'
import { lecturer, student2, ctx } from '../lib/users.mjs'

/** The lecturer opens the exam reports. */
export async function examReports() {
  const { exam } = ctx
  let r = await lecturer.get(`/exams/${exam.id}/integrity`)
  check(
    'integrity report lists the attempt (never says cheated)',
    r.status === 200 &&
      r.data[0].focusLosses === 1 &&
      !JSON.stringify(r.data).toLowerCase().includes('cheat'),
  )
  r = await lecturer.get(`/exams/${exam.id}/results`)
  check(
    'exam statistics',
    r.status === 200 && r.data.stats.submitted === 1 && Number(r.data.stats.passRate) === 100,
  )
  r = await student2.get('/notifications')
  check('student is notified that the result is ready', JSON.stringify(r.data).includes('Result released'))
}
