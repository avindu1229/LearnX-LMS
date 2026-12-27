import { check } from '../lib/checks.mjs'
import { lecturer, student, ctx } from '../lib/users.mjs'

/** Puts a new month on sale, some months from now, and gives back its price number. */
export async function sellMonth(monthsFromNow, price) {
  const now = new Date()
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthsFromNow, 1))
  const period = first.toISOString().slice(0, 7)
  const r = await lecturer.post(`/courses/${ctx.courseId}/pricing`, { period, price })
  return r.data.find((p) => p.period === period).id
}

/** Five checkouts at the same moment, each one trying to set its own status. */
export async function checkoutSecurity() {
  const pricingId = await sellMonth(3, 2800)
  const payments = async () => (await student.get('/me/payments')).data
  const before = (await payments()).length
  await student.post('/cart/items', { pricingId, status: 'ACTIVE', price: 1 })

  // The browser may not decide the status or the amount.
  const trick = { status: 'ACTIVE', amount: 1 }
  const answers = await Promise.all([1, 2, 3, 4, 5].map(() => student.post('/registrations/checkout', trick)))
  const made = answers.filter((r) => r.status === 201)
  const refused = answers.filter((r) => r.status === 409 && r.data.code === 'invalid_state')
  check(
    'SECURITY: checkouts at the same time make one payment, the others find an empty cart (409)',
    made.length === 1 && refused.length === 4,
    answers.map((r) => `${r.status} ${r.data?.code ?? ''}`).join(', '),
  )
  check('only one payment was added', (await payments()).length === before + 1)
  check('the cart is empty', (await student.get('/cart')).data.items.length === 0)

  const { payment } = made[0].data
  check(
    'SECURITY: a status or amount from the browser is ignored',
    payment.status === 'AWAITING_SLIP' &&
      Number(payment.amount) === 2800 &&
      payment.registrations.every((x) => x.status === 'PENDING_PAYMENT'),
    JSON.stringify(payment),
  )
  await student.post(`/payments/${payment.id}/cancel`)
}
