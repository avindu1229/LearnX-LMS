import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, student, ctx } from '../lib/users.mjs'

/** A lecturer checks a payment for their own course. Works with PAYMENT_LECTURER_VERIFY on and off. */
export async function lecturerReview() {
  const c = ctx.courseId
  const now = new Date()
  const period = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1)).toISOString().slice(0, 7)
  let r = await lecturer.post(`/courses/${c}/pricing`, { period, price: 2600 })
  const pricingId = r.data.find((p) => p.period === period).id
  const pay = (await student.post('/registrations/enrol', { pricingId })).data
  await student.post(`/payments/${pay.id}/slip-on-whatsapp`)

  r = await student.get(`/me/payments/${pay.id}/history`)
  check(
    'student sees what happened with the payment',
    r.status === 200 && r.data.map((h) => h.action).join(',') === 'CREATED,SLIP_ON_WHATSAPP',
  )
  r = await lecturer2.post(`/lecturer/payments/${pay.id}/approve`)
  check("SECURITY: a lecturer cannot approve for another lecturer's course (403)", r.status === 403)
  r = await student.post(`/lecturer/payments/${pay.id}/approve`)
  check('SECURITY: a student cannot use the lecturer address (403)', r.status === 403)
  r = await lecturer.post(`/admin/payments/${pay.id}/approve`)
  check('SECURITY: a lecturer cannot use the admin address (403)', r.status === 403)

  const { enabled } = (await lecturer.get('/lecturer/payments/enabled')).data
  if (!enabled) {
    r = await lecturer.get('/lecturer/payments')
    check('switched off: the list is closed (403)', r.status === 403)
    r = await lecturer.post(`/lecturer/payments/${pay.id}/approve`)
    check('switched off: the lecturer cannot approve (403)', r.status === 403)
    return
  }
  r = await lecturer.get('/lecturer/payments?status=PENDING')
  check('lecturer sees the waiting payment', r.status === 200 && r.data.page.items.some((p) => p.id === pay.id))
  r = await lecturer2.get('/lecturer/payments')
  check('SECURITY: another lecturer does not see it', r.data.page.items.every((p) => p.id !== pay.id))
  r = await lecturer.post(`/lecturer/payments/${pay.id}/reject`, { reason: 'The amount is not right.' })
  check('lecturer rejects with a reason', r.status === 200 && r.data.status === 'REJECTED')
  await student.post(`/payments/${pay.id}/slip-on-whatsapp`)
  r = await lecturer.post(`/lecturer/payments/${pay.id}/approve`)
  check('lecturer approves the new slip', r.status === 200 && r.data.status === 'APPROVED')
  r = await lecturer.post(`/lecturer/payments/${pay.id}/approve`)
  check('not twice (409)', r.status === 409)
}
