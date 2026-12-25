import { check } from '../lib/checks.mjs'
import { admin, lecturer, student, student2, ctx, run } from '../lib/users.mjs'

/** The next month as YYYY-MM. */
function nextMonth() {
  const d = new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 7)
}

/** The student enrols in one more month and sends the slip on WhatsApp. Then the admin activates it. */
export async function whatsAppSlip() {
  const c = ctx.courseId
  const period = nextMonth()
  await lecturer.post(`/courses/${c}/pricing`, { period, price: 2700 })
  const month = async () => {
    const list = (await student.get(`/catalog/courses?search=PHY-${run}`)).data.items
    return list.find((x) => x.id === c).periods.find((p) => p.period === period)
  }
  const pricingId = (await month()).pricingId
  check('only the paid month is open: the next month is still for sale', (await month()).state === 'NONE')
  let r = await student2.post('/registrations/enrol', { pricingId })
  check('a student with the whole course cannot enrol again (409)', r.status === 409)
  r = await student.post('/registrations/enrol', { pricingId })
  const first = r.data
  check('enrol now makes one payment', r.status === 201 && first.status === 'AWAITING_SLIP')
  r = await student.post('/registrations/enrol', { pricingId })
  check('the same month cannot be ordered twice (409)', r.status === 409)
  r = await student2.post(`/payments/${first.id}/slip-on-whatsapp`)
  check("SECURITY: not for another student's payment (404)", r.status === 404)
  r = await student2.post(`/payments/${first.id}/cancel`)
  check('SECURITY: another student cannot cancel it (404)', r.status === 404)

  r = await student.post(`/payments/${first.id}/cancel`)
  check('student cancels the order', r.data.status === 'CANCELLED' && (await month()).state === 'NONE')
  r = await admin.post(`/admin/payments/${first.id}/approve`)
  check('a cancelled order cannot be activated (409)', r.status === 409)

  const second = (await student.post('/registrations/enrol', { pricingId })).data
  r = await student.post(`/payments/${second.id}/slip-on-whatsapp`)
  check(
    'slip on WhatsApp: the payment waits for the admin',
    r.data.status === 'PENDING' && r.data.slipChannel === 'WHATSAPP',
  )
  r = await student.post(`/payments/${second.id}/slip-on-whatsapp`)
  check('opening WhatsApp again changes nothing', r.status === 200)
  check('the month shows as waiting', (await month()).state === 'PENDING')
  r = await admin.get(`/notifications?category=PAYMENT`)
  check('the admin is told', JSON.stringify(r.data).includes(second.reference))
  r = await admin.post(`/admin/payments/${second.id}/approve`)
  check('admin activates it without an uploaded slip', r.data?.status === 'APPROVED')
  check('now this month is open too', (await month()).state === 'OPEN')
  r = await student.post(`/payments/${second.id}/slip-on-whatsapp`)
  check('an approved payment stays approved (409)', r.status === 409)
}
