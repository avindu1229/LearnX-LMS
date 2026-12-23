/** "In 2 h 5 min" / "5 min ago" style text for exam times. */
export function relTime(iso?: string | null): string {
  if (!iso) return ''
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  const abs = Math.abs(mins)
  const text =
    abs < 60
      ? `${abs} min`
      : abs < 1440
        ? `${Math.floor(abs / 60)} h ${abs % 60} min`
        : `${Math.round(abs / 1440)} days`
  return mins >= 0 ? `in ${text}` : `${text} ago`
}

/** Value for <input type="datetime-local"> from a Date, in the browser's time zone. */
export const toLocalInput = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
