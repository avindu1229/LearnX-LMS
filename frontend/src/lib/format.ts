export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'medium' })

export const formatLkr = (amount: number) =>
  `LKR ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`

/** "LOGIN_SUCCESS" → "Login success" */
export const humanize = (code: string = '') =>
  code.charAt(0) + code.slice(1).toLowerCase().replaceAll('_', ' ')
