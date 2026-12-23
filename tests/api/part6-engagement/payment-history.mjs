import { check } from '../lib/checks.mjs'
import { admin, student, student2, ctx } from '../lib/users.mjs'

/** The payment history, and who may download the slip. */
export async function paymentHistory() {
  const { pay } = ctx
  let r = await admin.get(`/admin/payments/${pay.id}`)
  check(
    'payment history: created, slip, rejected, slip, approved',
    r.status === 200 &&
      r.data.history.map((h) => h.action).join(',') ===
        'CREATED,SLIP_UPLOADED,REJECTED,SLIP_UPLOADED,APPROVED',
  )
  const slipId = r.data.payment.slips[0].id
  r = await student2.get(`/payments/${pay.id}/slips/${slipId}/download`)
  check('SECURITY: another student cannot download the slip (404)', r.status === 404)
  r = await student.get(`/payments/${pay.id}/slips/${slipId}/download`)
  check('owner can download their slip', r.status === 200)
}
