/** AI tutor: ideas that are connected, like in a brain. */
const network = (
  <g>
    <path d="M205 95 L250 35 L310 70 L375 25 M250 35 L262 118 L310 70 L362 112 L375 25 M205 95 L262 118 L362 112" />
    {[
      [205, 95],
      [250, 35],
      [310, 70],
      [375, 25],
      [262, 118],
      [362, 112],
    ].map(([x, y]) => (
      <circle key={x} className="dot" cx={x} cy={y} r="7" />
    ))}
  </g>
)

/** Ask my course: an open book with a question. */
const book = (
  <g>
    <path d="M300 52 C275 34 240 34 210 42 V122 C240 114 275 114 300 130 C325 114 360 114 390 122 V42 C360 34 325 34 300 52 V130" />
    <path d="M230 62 H278 M230 80 H278 M230 98 H262" />
    <path d="M334 66 A13 13 0 1 1 352 80 Q347 84 347 92" strokeWidth="4" />
    <circle className="dot" cx="347" cy="102" r="3" />
  </g>
)

/** Practice: a target with an arrow in the middle. */
const target = (
  <g>
    {[58, 38, 18].map((r) => (
      <circle key={r} cx="300" cy="72" r={r} />
    ))}
    <circle className="dot" cx="300" cy="72" r="6" />
    <path d="M300 72 L388 12 M388 12 V32 M388 12 H366" strokeWidth="4" />
  </g>
)

/** Flashcards: three cards in a fan. */
const cards = (
  <g>
    {[-16, 0, 16].map((turn) => (
      <rect key={turn} x="250" y="28" width="96" height="112" rx="12" transform={`rotate(${turn} 298 170)`} />
    ))}
    <path d="M272 66 H324 M272 86 H306" strokeWidth="4" />
  </g>
)

/** The line drawing in the banner of each study page. */
export const studyArt = { network, book, target, cards }
