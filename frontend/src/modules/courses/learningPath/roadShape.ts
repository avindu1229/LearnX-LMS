/** The height of one stop on the road, in pixels. */
export const STOP_HEIGHT = 158
/** Where the middle of the first circle is, from the top. */
const FIRST_STOP = 48
/** The road goes middle, right, middle, left, and starts again. In percent of the width. */
const TURNS = [50, 78, 50, 22]

/** The place of stop number `index`: x in percent, y in pixels. */
export const stopPlace = (index: number) => ({
  x: TURNS[index % TURNS.length],
  y: FIRST_STOP + index * STOP_HEIGHT,
})

/** Draws a smooth road from the first stop to stop number `last`, as an SVG path. */
export function roadTo(last: number) {
  const start = stopPlace(0)
  let path = `M ${start.x} ${start.y}`
  for (let i = 1; i <= last; i++) {
    const from = stopPlace(i - 1)
    const to = stopPlace(i)
    const middle = (from.y + to.y) / 2
    path += ` C ${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`
  }
  return path
}
