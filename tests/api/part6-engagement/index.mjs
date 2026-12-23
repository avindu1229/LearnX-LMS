import { notifications } from './notifications.mjs'
import { postAnnouncements } from './post-announcements.mjs'
import { readAnnouncements } from './read-announcements.mjs'
import { xpAndBadges } from './xp-and-badges.mjs'
import { priceAndCart } from './price-and-cart.mjs'
import { uploadSlip } from './upload-slip.mjs'
import { reviewPayment } from './review-payment.mjs'
import { paymentHistory } from './payment-history.mjs'

/** Part 6: notifications, announcements, XP and payments. The steps must run in this order. */
export async function part6() {
  await notifications()
  await postAnnouncements()
  await readAnnouncements()
  await xpAndBadges()
  await priceAndCart()
  await uploadSlip()
  await reviewPayment()
  await paymentHistory()
}
