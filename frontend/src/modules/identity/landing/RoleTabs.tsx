import { ArrowRight, Check } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { roles } from './roleTexts'

/** Click a role to see what it can do. */
export function RoleTabs() {
  const [active, setActive] = useState(0)
  const role = roles[active]
  return (
    <div className="lp-roles">
      <div className="lp-role-tabs" role="tablist">
        {roles.map((r, i) => (
          <button
            key={r.key}
            role="tab"
            aria-selected={i === active}
            className={`lp-role-tab ${i === active ? 'active' : ''}`}
            onClick={() => setActive(i)}
          >
            {i === active ? (
              <motion.span
                layoutId="role-bg"
                className="lp-role-tab-bg"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            ) : null}
            <strong>
              <r.icon size={18} color={i === active ? 'var(--brand)' : undefined} /> {r.label}
            </strong>
            <span>{r.short}</span>
          </button>
        ))}
      </div>
      <div className="lp-role-panel" role="tabpanel">
        <AnimatePresence mode="wait">
          <motion.div
            key={role.key}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25 }}
          >
            <h3 style={{ fontSize: '1.4rem', letterSpacing: '-0.02em' }}>{role.title}</h3>
            <ul className="lp-role-list">
              {role.items.map((item) => (
                <li key={item}>
                  <Check size={16} />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              className="btn btn-primary"
              style={{ marginTop: '1.25rem' }}
              to={role.key === 'student' ? '/register' : '/login'}
            >
              {role.key === 'student' ? 'Create a student account' : 'Sign in'} <ArrowRight size={16} />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
