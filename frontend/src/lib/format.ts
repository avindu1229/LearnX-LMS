/** A date with the time: "22 Dec 2026, 14:30". */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** Only the date: "22 Dec 2026". */
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'medium' })

/** A month: "2026-12" → "December 2026". */
export const formatMonth = (period: string) =>
  period ? new Date(`${period}-01T00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : ''

/** A saved time, in the form that a date and time field needs: "2026-12-24T18:30". */
export const toLocalInput = (iso: string) => {
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/** Money in rupees: "LKR 2,500.00". */
export const formatLkr = (amount: number) =>
  `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`

/** "LOGIN_SUCCESS" → "Login success" */
export const humanize = (code: string = '') =>
  code.charAt(0) + code.slice(1).toLowerCase().replaceAll('_', ' ')

/** A number with its word: "1 topic", "3 topics". */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
