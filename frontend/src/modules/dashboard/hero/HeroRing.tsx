import { motion } from 'motion/react'

/** A glowing ring for the hero panel. */
export function HeroRing({ value, children }: { value: number; children: React.ReactNode }) {
  const size = 96,
    stroke = 8,
    r = (size - stroke) / 2,
    c = 2 * Math.PI * r
  return (
    <div className="hero-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="heroRingGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgb(255 255 255 / 0.14)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#heroRingGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="hero-ring-center">{children}</div>
    </div>
  )
}

/** Grey boxes while the numbers load. */
export function PanelSkeleton() {
  return (
    <div className="hero-panel-row" aria-hidden>
      <HeroRing value={0}>
        <small>…</small>
      </HeroRing>
      <div className="hero-panel-stats">
        <small>Loading…</small>
      </div>
    </div>
  )
}
