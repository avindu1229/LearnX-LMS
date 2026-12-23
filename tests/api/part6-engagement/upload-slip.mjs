import { check } from '../lib/checks.mjs'
import { makePdf } from '../lib/make-pdf.mjs'
import { student, ctx } from '../lib/users.mjs'

/** The student uploads the bank slip. */
export async function uploadSlip() {
  const { pay } = ctx
  const slip = (amount, file = makePdf(['Bank slip', pay.reference])) => {
    const f = new FormData()
    f.set('file', file, 'slip.pdf')
    f.set('paymentDate', new Date().toISOString().slice(0, 10))
    f.set('paymentMethod', 'BANK_TRANSFER')
    f.set('amount', String(amount))
    return student.upload(`/payments/${pay.id}/slip`, f)
  }
  ctx.slip = slip
  let r = await slip(2000)
  check('slip with the wrong amount is rejected (400)', r.status === 400)
  r = await slip(2500, new Blob(['MZ fake exe'], { type: 'application/pdf' }))
  check('SECURITY: a fake PDF slip is rejected (415)', r.status === 415)
  r = await slip(2500)
  check(
    'student uploads the bank slip (PENDING)',
    r.status === 200 && r.data.status === 'PENDING' && r.data.slips.length === 1,
  )
  r = await slip(2500)
  check('a second slip while waiting is refused (409)', r.status === 409)
  r = await student.post(`/admin/payments/${pay.id}/approve`)
  check('SECURITY: a student cannot approve payments (403)', r.status === 403)
}
