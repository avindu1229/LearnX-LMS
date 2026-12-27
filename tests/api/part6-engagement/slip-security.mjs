import { check } from '../lib/checks.mjs'
import { makePdf } from '../lib/make-pdf.mjs'
import { student } from '../lib/users.mjs'
import { sellMonth } from './checkout-security.mjs'

const DAY = 24 * 60 * 60 * 1000
const MAX_BYTES = 5 * 1024 * 1024

/** A PDF with exactly this many bytes. The start is real, the rest is empty space. */
function pdfOfSize(bytes) {
  const pdf = makePdf(['Big bank slip'])
  return new Blob([pdf, new Uint8Array(bytes - pdf.size)], { type: 'application/pdf' })
}

/** Slips with a wrong date, a wrong size or their own status. */
export async function slipSecurity() {
  const pricingId = await sellMonth(4, 2900)
  // The browser may not decide the status here either.
  const pay = (await student.post('/registrations/enrol', { pricingId, status: 'ACTIVE' })).data
  check('SECURITY: "Enrol now" ignores a status from the browser', pay.status === 'AWAITING_SLIP')

  /** Sends a correct slip. Each test changes only one thing. */
  const send = (changes) => {
    const form = new FormData()
    const today = new Date().toISOString().slice(0, 10)
    const fields = { paymentDate: today, paymentMethod: 'BANK_TRANSFER', amount: '2900', ...changes }
    form.set('file', fields.file ?? makePdf(['Bank slip', pay.reference]), 'slip.pdf')
    delete fields.file
    for (const [name, value] of Object.entries(fields)) form.set(name, value)
    return student.upload(`/payments/${pay.id}/slip`, form)
  }

  // Two days, because the server allows for the time difference with Sri Lanka.
  const future = new Date(Date.now() + 2 * DAY).toISOString().slice(0, 10)
  let r = await send({ paymentDate: future })
  check(
    'a payment date in the future is rejected (400)',
    r.status === 400 && r.data.error.includes('future'),
    JSON.stringify(r.data),
  )
  r = await send({ file: pdfOfSize(MAX_BYTES + 1) })
  check('SECURITY: a slip over 5 MB is rejected (413)', r.status === 413, `${r.status}`)
  r = await student.get(`/me/payments/${pay.id}`)
  check(
    'rejected slips change nothing',
    r.data.status === 'AWAITING_SLIP' && r.data.slips.length === 0,
    JSON.stringify(r.data),
  )
  r = await send({ file: pdfOfSize(MAX_BYTES), status: 'APPROVED' })
  check(
    'SECURITY: a slip of exactly 5 MB is accepted, but it cannot approve itself',
    r.status === 200 &&
      r.data.status === 'PENDING' &&
      r.data.registrations.every((x) => x.status === 'PAYMENT_SUBMITTED'),
    `${r.status} ${JSON.stringify(r.data)}`,
  )
}
