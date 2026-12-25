import type { CoverArtName } from './courseLook'

/** Science: an atom with three orbits. */
const orbits = (
  <g>
    {[0, 60, 120].map((turn) => (
      <ellipse key={turn} cx="300" cy="70" rx="95" ry="34" transform={`rotate(${turn} 300 70)`} />
    ))}
    <circle className="dot" cx="300" cy="70" r="9" />
    <circle className="dot" cx="395" cy="70" r="5" />
    <circle className="dot" cx="252" cy="-12" r="5" />
    <circle className="dot" cx="252" cy="152" r="5" />
  </g>
)

/** Mathematics: two axes, a curve and a triangle. */
const graph = (
  <g>
    <path d="M190 120 H400 M215 140 V10" />
    <path d="M215 118 C250 118 258 30 292 30 S335 105 395 22" strokeWidth="3" />
    <path d="M330 120 V84 H384 Z" />
    <circle className="dot" cx="292" cy="30" r="5" />
  </g>
)

/** ICT: a chip with its wires. */
const circuit = (
  <g>
    <rect x="265" y="35" width="70" height="70" rx="10" />
    <rect x="283" y="53" width="34" height="34" rx="5" />
    <path d="M265 50 H225 V20 M265 70 H195 M265 90 H225 V125 M335 50 H372 V18 M335 70 H400 M335 90 H372 V125" />
    {[
      [225, 20],
      [195, 70],
      [225, 125],
      [372, 18],
      [372, 125],
    ].map(([x, y]) => (
      <circle key={`${x}-${y}`} className="dot" cx={x} cy={y} r="5" />
    ))}
  </g>
)

/** Languages: two speech bubbles. */
const speech = (
  <g>
    <path d="M215 25 H305 A14 14 0 0 1 319 39 V67 A14 14 0 0 1 305 81 H250 L230 99 V81 H215 A14 14 0 0 1 201 67 V39 A14 14 0 0 1 215 25 Z" />
    <path d="M335 60 H372 A14 14 0 0 1 386 74 V100 A14 14 0 0 1 372 114 V130 L354 114 H300 A14 14 0 0 1 286 100 V96" />
    <path d="M224 46 H296 M224 60 H272" strokeWidth="3" />
  </g>
)

/** Every other subject: calm waves. */
const waves = (
  <g>
    {[0, 22, 44, 66].map((y) => (
      <path
        key={y}
        d={`M180 ${50 + y} C230 ${10 + y} 270 ${95 + y} 320 ${50 + y} S395 ${20 + y} 420 ${45 + y}`}
      />
    ))}
  </g>
)

/** The line drawing for each subject. */
export const coverArt: Record<CoverArtName, React.ReactNode> = { orbits, graph, circuit, speech, waves }
