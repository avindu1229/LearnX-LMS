import { notifications } from './notifications.mjs'
import { hideAnnouncement } from './hide-announcement.mjs'
import { editAnnouncement } from './edit-announcement.mjs'
import { postAnnouncements } from './post-announcements.mjs'
import { readAnnouncements } from './read-announcements.mjs'
import { xpAndBadges } from './xp-and-badges.mjs'
import { paymentSettings } from './payment-settings.mjs'
import { whatsAppSlip } from './whatsapp-slip.mjs'
import { priceAndCart } from './price-and-cart.mjs'
import { uploadSlip } from './upload-slip.mjs'
import { reviewPayment } from './review-payment.mjs'
import { paymentHistory } from './payment-history.mjs'
import { lecturerReview } from './lecturer-review.mjs'
import { checkoutSecurity } from './checkout-security.mjs'
import { slipSecurity } from './slip-security.mjs'
import { notificationEmails } from './notification-emails.mjs'

/** Part 6: notifications, announcements, XP and payments. The steps must run in this order. */
export async function part6() {
  await notifications()
  await hideAnnouncement()
  await editAnnouncement()
  await postAnnouncements()
  await readAnnouncements()
  await xpAndBadges()
  await paymentSettings()
  await priceAndCart()
  await uploadSlip()
  await reviewPayment()
  await paymentHistory()
  await whatsAppSlip()
  await lecturerReview()
  await checkoutSecurity()
  await slipSecurity()
  await notificationEmails()
}
