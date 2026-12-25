import { check } from '../lib/checks.mjs'
import { admin, student, ctx } from '../lib/users.mjs'

/** The admin got a receipt on WhatsApp, and activates one month in all classes of the course. */
export async function activateMonth() {
  const { course } = ctx.months
  const input = { studentId: student.user.id, period: '2027-03' }
  let r = await student.post(`/admin/courses/${course}/month-access`, input)
  check('SECURITY: a student cannot activate a month (403)', r.status === 403)
  r = await admin.post(`/admin/courses/${course}/month-access`, { ...input, period: 'March' })
  check('a wrong month is refused (400)', r.status === 400)
  const before = (await student.get(`/courses/${course}/packages`)).data
  r = await admin.post(`/admin/courses/${course}/month-access`, input)
  check('admin activates one month without an order', r.status === 201)
  const after = (await student.get(`/courses/${course}/packages`)).data
  check(
    'one more month is open in every class, and not more',
    after.length > 1 && after.every((c, i) => c.openMonthCount === before[i].openMonthCount + 1),
  )
}
