/** Tiny dots that drift upwards behind the banner text. Pure decoration. */
const sparks = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: (i * 0.9) % 7,
  size: 2 + (i % 3),
  dur: 7 + (i % 5),
}))

/** Tiny dots that move up behind the text. */
export function HeroSparks() {
  return (
    <div className="hero-sparks" aria-hidden>
      {sparks.map((s, i) => (
        <span
          key={i}
          style={{
            left: s.left,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
    </div>
  )
}
