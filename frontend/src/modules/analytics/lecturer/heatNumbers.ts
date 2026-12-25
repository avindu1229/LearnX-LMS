import type { Heatmap } from '../api/classApi'

/** One row of the heatmap. */
export type HeatRow = Heatmap['students'][number]

/** How the rows can be sorted. */
export type HeatOrder = 'weakest' | 'name'

/** The average of some scores. Empty scores do not count. */
export function average(scores: (number | null | undefined)[]): number | null {
  const known = scores.filter((score) => score != null)
  if (known.length === 0) return null
  return known.reduce((sum, score) => sum + score, 0) / known.length
}

/** The average of one student over all topics. */
const rowAverage = (row: HeatRow) => average(row.cells.map((cell) => cell.percentage))

/** Sorts by name, or the weakest student first. Students without results come last. */
export function sortRows(rows: HeatRow[], order: HeatOrder): HeatRow[] {
  const byName = [...rows].sort((a, b) => a.fullName.localeCompare(b.fullName))
  if (order === 'name') return byName
  return byName.sort((a, b) => (rowAverage(a) ?? 101) - (rowAverage(b) ?? 101))
}

/** Every topic with the class average and the number of weak students, the weakest topic first. */
export function topicNumbers(heatmap: Heatmap) {
  return heatmap.topics
    .map((topic) => {
      const cells = heatmap.students.flatMap((s) => s.cells.filter((c) => c.topicId === topic.id))
      return {
        ...topic,
        average: average(cells.map((c) => c.percentage)),
        weak: cells.filter((c) => c.status === 'WEAK').length,
      }
    })
    .sort((a, b) => (a.average ?? 101) - (b.average ?? 101))
}
