// The shared look of all charts. The colours are checked for colour-blind safety, so do not pick your own.
/** Same values as --chart-1 … --chart-5 in theme.css. */
export const chartColors = ['#2f54eb', '#d97706', '#0891b2', '#db2777', '#4d7c0f'] as const

/** One line or bar group in a chart. */
export interface Series {
  key: string
  label: string
}

/** One row of data: names and numbers. */
export type Row = Record<string, string | number>

/** The look of the axis lines, the same in every chart. */
export const axis = { stroke: '#9aa3b2', fontSize: 12, tickLine: false, axisLine: false } as const
