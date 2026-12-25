import { check } from '../lib/checks.mjs'
import { admin, student, ctx } from '../lib/users.mjs'

/** The admin rejects and then approves the payment. */
export async function reviewPayment() {
  const c = ctx.courseId
  const { pay, slip } = ctx
  let r = await admin.get('/admin/payments?status=PENDING')
  check(
    'admin sees the pending payment with the student',
    r.status === 200 &&
      r.data.counts.pending >= 1 &&
      r.data.page.items.some((p) => p.id === pay.id && p.student.fullName === 'Kasun Perera'),
  )
  r = await admin.post(`/admin/payments/${pay.id}/reject`, { reason: 'no' })
  check('a rejection needs a real reason (400)', r.status === 400)
  r = await admin.post(`/admin/payments/${pay.id}/reject`, {
    reason: 'The slip is not readable. Please upload a clearer photo.',
  })
  check(
    'admin rejects the slip; student is told why',
    r.status === 200 &&
      r.data.status === 'REJECTED' &&
      JSON.stringify((await student.get('/notifications?category=PAYMENT')).data).includes('not readable'),
  )
  r = await slip(2500)
  check(
    'student uploads a new slip after rejection',
    r.status === 200 && r.data.status === 'PENDING' && r.data.slips.length === 2,
  )
  r = await admin.post(`/admin/payments/${pay.id}/approve`)
  check(
    'admin approves: registration ACTIVE',
    r.status === 200 &&
      r.data.status === 'APPROVED' &&
      r.data.registrations.every((x) => x.status === 'ACTIVE'),
  )
  r = await admin.post(`/admin/payments/${pay.id}/approve`)
  check('a payment cannot be approved twice (409)', r.status === 409)
  r = await student.get(`/courses/${c}`)
  check('the student can now open the course (enrolled by the payment)', r.status === 200)
}
