import { check } from '../lib/checks.mjs'
import { lecturer, lecturer2, student, student2, anon, ctx, run } from '../lib/users.mjs'

/** The lecturer sets a price; the student fills the cart and checks out. */
export async function priceAndCart() {
  const c = ctx.courseId

  const month = new Date().toISOString().slice(0, 7)
  let r = await lecturer.post(`/courses/${c}/pricing`, { period: month, price: 2500 })
  check("lecturer sets this month's price", r.status === 201)
  r = await lecturer.post(`/courses/${c}/pricing`, { period: month, price: 3000 })
  check('one price per month (409 duplicate)', r.status === 409)
  r = await lecturer2.post(`/courses/${c}/pricing`, { period: '2030-01', price: 1 })
  check('SECURITY: another lecturer cannot set prices (404)', r.status === 404)
  r = await anon.get(`/catalog/courses?search=PHY-${run}`)
  const item = r.data?.items?.find((x) => x.id === c)
  check(
    'public catalogue lists the course with its monthly price',
    r.status === 200 && item?.periods.some((p) => p.period === month && Number(p.price) === 2500),
    JSON.stringify(r.data).slice(0, 300),
  )
  const pricingId = item.periods.find((p) => p.period === month).pricingId
  r = await student2.post('/cart/items', { pricingId })
  check('already-enrolled student cannot buy the course again (409)', r.status === 409)
  r = await student.post('/cart/items', { pricingId })
  check(
    'student adds the course to the cart',
    r.status === 201 && r.data.items.length === 1 && Number(r.data.total) === 2500,
  )
  r = await student.post('/cart/items', { pricingId })
  check('the same item cannot be added twice (409)', r.status === 409)
  r = await student.post('/registrations/checkout')
  const pay = r.data?.payment
  ctx.pay = pay
  check(
    'checkout: one payment with a unique reference, cart emptied',
    r.status === 201 &&
      /^REG-\d{4}-\d{5}$/.test(pay.reference) &&
      pay.status === 'AWAITING_SLIP' &&
      r.data.bank.accountNumber,
    JSON.stringify(r.data).slice(0, 300),
  )
  check(
    'registration waits for payment',
    (await student.get('/me/registrations')).data.some(
      (x) => x.courseId === c && x.status === 'PENDING_PAYMENT',
    ) && (await student.get('/cart')).data.items.length === 0,
  )
  r = await student.post('/registrations/checkout')
  check('checkout with an empty cart (409)', r.status === 409)
  r = await student2.get(`/me/payments/${pay.id}`)
  check('SECURITY: another student cannot see this payment (404)', r.status === 404)
}
