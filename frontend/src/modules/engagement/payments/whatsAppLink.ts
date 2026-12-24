import { formatLkr, formatMonth } from '../../../lib/format'
import type { Payment } from '../api/paymentsApi'

/** Opens a WhatsApp chat with this number. The text is ready in the box, and the person presses send. */
export const whatsAppLink = (number: string, text: string) =>
  `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

/** The message that goes to the admin together with the slip. */
export function slipMessage(payment: Payment, studentName: string) {
  const months = payment.registrations.map((r) => `- ${r.courseTitle}, ${formatMonth(r.period)}`)
  return [
    'Hello, I want to enrol in LearnX.',
    `Reference: ${payment.reference}`,
    `Student: ${studentName}`,
    ...months,
    `Paid: ${formatLkr(payment.amount)}`,
    'My payment slip is attached.',
  ].join('\n')
}
