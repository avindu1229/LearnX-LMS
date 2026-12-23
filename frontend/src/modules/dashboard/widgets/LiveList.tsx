import { Award, ClipboardList, CreditCard, type LucideIcon, Sparkles, Upload, UserPlus } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { EmptyState } from '../../../components/Messages'
import { ease } from '../../../components/motion/ease'
import type { AdminDashboard } from '../api/dashboardApi'

/** The icon for each kind of event. */
const liveIcon: Record<AdminDashboard['live'][number]['kind'], LucideIcon> = {
  join: UserPlus,
  exam: ClipboardList,
  upload: Upload,
  badge: Award,
  payment: CreditCard,
}

/** The newest events on LearnX. The list slowly rotates so the card feels alive. */
export function LiveList({ events }: { events: AdminDashboard['live'] }) {
  const [start, setStart] = useState(0)
  useEffect(() => {
    if (events.length <= 4) return
    const t = setInterval(() => setStart((s) => (s + 1) % events.length), 4000)
    return () => clearInterval(t)
  }, [events.length])
  if (events.length === 0) return <EmptyState title="No activity yet" />
  const shown =
    events.length <= 4
      ? events.map((e, i) => ({ ...e, key: i }))
      : [0, 1, 2, 3].map((k) => ({
          ...events[(start + k) % events.length],
          key: (start + k) % events.length,
        }))
  return (
    <ul className="live-list">
      <AnimatePresence initial={false} mode="popLayout">
        {shown.map((e) => {
          const Icon = liveIcon[e.kind] ?? Sparkles
          return (
            <motion.li
              key={e.key}
              layout
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4, ease }}
            >
              <span className={`live-ico live-${e.kind}`}>
                <Icon size={14} />
              </span>
              <span>
                <strong>{e.who}</strong> {e.what} <small className="muted">· {ago(e.at)}</small>
              </span>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

/** How long ago it was. Example: "5 min ago". */
function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  return m < 1
    ? 'just now'
    : m < 60
      ? `${m} min ago`
      : m < 1440
        ? `${Math.round(m / 60)} h ago`
        : `${Math.round(m / 1440)} d ago`
}
