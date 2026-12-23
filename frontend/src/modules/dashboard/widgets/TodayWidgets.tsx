import {
  CalendarClock,
  CircleCheck,
  ClipboardList,
  GraduationCap,
  type LucideIcon,
  Sparkles,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/Messages'
import { ease } from '../../../components/motion/ease'
import { useApi } from '../../../lib/useApi'
import { dashboardApi, type TimelineItem } from '../api/dashboardApi'

/** The icon for each kind of plan. */
const kindIcon: Record<TimelineItem['kind'], LucideIcon> = {
  class: GraduationCap,
  exam: ClipboardList,
  ai: Sparkles,
  task: CircleCheck,
}

/** Today's plan as a line of times. */
function Schedule({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) return <EmptyState title="Nothing planned for today" icon={CalendarClock} />
  return (
    <ol className="timeline">
      {items.map((it, i) => {
        const Icon = kindIcon[it.kind]
        return (
          <motion.li
            key={`${it.title}-${i}`}
            className={`tl-item tl-${it.state} tl-${it.kind}`}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.4, ease }}
          >
            <span className="tl-time">{timeLabel(it.at)}</span>
            <span className="tl-dot">
              <Icon size={13} />
            </span>
            <div className="tl-body">
              <Link to={it.link}>
                <strong>{it.title}</strong>
              </Link>
              <small className="muted">{it.meta}</small>
            </div>
            {it.state === 'now' ? (
              <span className="tl-now">Now</span>
            ) : it.state === 'done' ? (
              <span className="tl-done">Done</span>
            ) : null}
          </motion.li>
        )
      })}
    </ol>
  )
}

/** "09:30" for today, "Fri 09:30" for another day, "Today" when there is no time. */
function timeLabel(at: string | null) {
  if (!at) return 'Today'
  const d = new Date(at)
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString()
    ? time
    : `${d.toLocaleDateString('en-GB', { weekday: 'short' })} ${time}`
}

/** Dashboard card: today's plan for a student. */
export function TodayStudentWidget() {
  const state = useApi(dashboardApi.student, [])
  return (
    <Card title="Today and this week" icon={CalendarClock}>
      <Loader state={state}>{(d) => <Schedule items={d.today} />}</Loader>
    </Card>
  )
}

/** Dashboard card: today's plan for a lecturer. */
export function TodayLecturerWidget() {
  const state = useApi(dashboardApi.lecturer, [])
  return (
    <Card title="Today and this week" icon={CalendarClock}>
      <Loader state={state}>{(d) => <Schedule items={d.today} />}</Loader>
    </Card>
  )
}
