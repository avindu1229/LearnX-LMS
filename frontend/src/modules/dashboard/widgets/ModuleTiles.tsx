import { ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../../app/AuthContext'
import { sectionsFor } from '../../../app/sections'

/** The colour of each module. */
const tone: Record<number, string> = { 1: '#64748b', 2: '#2f54eb', 3: '#0891b2', 4: '#15803d', 5: '#d97706' }

/**
 * "Your modules": one tile per module the signed-in role can use, with every page of that module.
 * Built from the same data as the sidebar, so it updates by itself when a module adds a page.
 */
export function ModuleTilesWidget() {
  const user = useCurrentUser()
  const sections = sectionsFor(user.role).filter((s) => s.number)

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2>Everything in one place</h2>
          <p className="muted" style={{ fontSize: '0.88rem' }}>
            Every page in your {user.role} panel. The small M-number shows which team module builds it.
          </p>
        </div>
      </header>
      <div className="mod-tiles">
        {sections.map((s, i) => (
          <motion.div
            key={s.key}
            className="mod-tile"
            style={{ '--tone': tone[s.number!] } as React.CSSProperties}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.07, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
              e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
            }}
          >
            <div className="mod-tile-head">
              <span className="mod-tile-num">M{s.number}</span>
              <strong>{s.title}</strong>
            </div>
            {s.hint ? <p className="mod-tile-hint">{s.hint}</p> : null}
            <ul>
              {s.items.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.to}>
                    <Link to={item.to} className={item.ai ? 'ai' : undefined}>
                      {Icon ? <Icon size={15} /> : null}
                      <span>{item.label}</span>
                      <ArrowUpRight size={14} className="go" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
