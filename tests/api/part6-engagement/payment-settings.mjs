import { check } from '../lib/checks.mjs'
import { admin, student } from '../lib/users.mjs'

/** The admin fills in the bank account and the WhatsApp number. The numbers here are only examples. */
export async function paymentSettings() {
  const input = {
    whatsappNumber: '070 000 0000',
    bankName: 'Test Bank',
    accountName: 'LearnX Test',
    accountNumber: '0000 0000',
    branch: 'Test Branch',
  }
  let r = await student.put('/admin/payment-settings', input)
  check('SECURITY: a student cannot change the payment details (403)', r.status === 403)
  r = await admin.put('/admin/payment-settings', { ...input, whatsappNumber: 'hello' })
  check('a wrong WhatsApp number is refused (400)', r.status === 400)
  r = await admin.put('/admin/payment-settings', input)
  check('admin saves the payment details', r.status === 200)
  r = await student.get('/payments/bank-details')
  check(
    'student sees them, and the number has the country code',
    r.data.whatsappNumber === '+94700000000' && r.data.accountNumber === '0000 0000',
  )
}
