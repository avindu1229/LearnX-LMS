/**
 * Livelier dashboard cards (owned by the group lead). All numbers are real: they come from /api/dashboard/{role}
 * and /api/me/learning/continue (see ./api.ts). Each card shows a friendly empty state when there is nothing yet.
 */
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  CircleCheck,
  ClipboardList,
  CreditCard,
  FilePlus2,
  Flame,
  GraduationCap,
  Megaphone,
  PlayCircle,
  Radio,
  Sparkles,
  Upload,
  UserPlus,
  Wand2,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Card, EmptyState, Loader } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { dashboardApi, type AdminDashboard, type TimelineItem } from './api'

const ease = [0.22, 1, 0.36, 1] as const

/* ---------- Continue learning (student) ---------- */

export function ContinueLearningWidget() {
  const state = useApi(dashboardApi.continueLearning, [])
  return (
    <Card title="Continue learning" icon={PlayCircle} className="card-continue">
      <Loader state={state}>
        {(items) => {
          const c = items[0]
          if (!c)
            return (
              <EmptyState title="Nothing opened yet" icon={BookOpenCheck}>
                <Link to="/courses">Open a course</Link> to start learning.
              </EmptyState>
            )
          return (
            <>
              <div className="cl-hero">
                <motion.div className="cl-thumb" whileHover={{ rotate: -4, scale: 1.05 }}>
                  <BookOpenCheck size={26} />
                </motion.div>
                <div className="cl-info">
                  <small className="muted">
                    {c.courseTitle} · {c.topicName}
                  </small>
                  <strong>{c.title}</strong>
                  <span className="muted">{c.progress}% of this course finished</span>
                </div>
              </div>
              <div className="cl-progress">
                <div className="progress progress-lg">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${c.progress}%` }}
                    transition={{ duration: 1.2, delay: 0.3, ease }}
                  />
                </div>
                <span className="cl-pct">{c.progress}%</span>
              </div>
              <Link to={`/courses/${c.courseId}`} className="btn btn-primary btn-block btn-shine">
                <PlayCircle size={17} />
                Resume
              </Link>
              {items.length > 1 ? (
                <div className="cl-next">
                  <small className="muted">Recently opened</small>
                  {items.slice(1, 3).map((n, i) => (
                    <Link key={n.materialId} to={`/courses/${n.courseId}`} className="cl-next-item">
                      <span>{i + 2}</span>
                      {n.title}
                    </Link>
                  ))}
                </div>
              ) : null}
            </>
          )
        }}
      </Loader>
    </Card>
  )
}

/* ---------- Today's schedule (student + lecturer) ---------- */

const kindIcon: Record<TimelineItem['kind'], LucideIcon> = {
  class: GraduationCap,
  exam: ClipboardList,
  ai: Sparkles,
  task: CircleCheck,
}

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

export function TodayStudentWidget() {
  const state = useApi(dashboardApi.student, [])
  return (
    <Card title="Today and this week" icon={CalendarClock}>
      <Loader state={state}>{(d) => <Schedule items={d.today} />}</Loader>
    </Card>
  )
}

export function TodayLecturerWidget() {
  const state = useApi(dashboardApi.lecturer, [])
  return (
    <Card title="Today and this week" icon={CalendarClock}>
      <Loader state={state}>{(d) => <Schedule items={d.today} />}</Loader>
    </Card>
  )
}

/* ---------- Activity heatmap (student + lecturer) ---------- */

function Heatmap({
  weeks,
  unit,
  label,
  side,
}: {
  weeks: number[][]
  unit: string
  label: string
  side: { value: number; text: string }
}) {
  const total = weeks.flat().reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...weeks.flat())
  const level = (v: number) => (v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)))
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <div className="heat">
      <div className="heat-summary">
        <div>
          <strong>{total}</strong>
          <small className="muted">{unit} in 16 weeks</small>
        </div>
        <div>
          <strong>
            <Flame size={16} className="heat-flame" />
            {side.value}
          </strong>
          <small className="muted">{side.text}</small>
        </div>
      </div>
      <div className="heat-grid" role="img" aria-label={`${label}: ${total} ${unit} in the last 16 weeks`}>
        {weeks.map((week, w) => (
          <div key={w} className="heat-col">
            {week.map((v, d) => (
              <motion.span
                key={d}
                className={`heat-cell l${level(v)}`}
                title={`${days[d]}, ${15 - w === 0 ? 'this week' : `${15 - w} week(s) ago`}: ${v} ${unit}`}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + w * 0.03 + d * 0.01, duration: 0.3 }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heat-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`heat-cell l${l}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}

export function StudyHeatmapWidget() {
  const state = useApi(dashboardApi.student, [])
  return (
    <Card title="Study activity" icon={Flame}>
      <Loader state={state}>
        {(d) => (
          <Heatmap
            weeks={d.heatmap.weeks}
            unit="activities"
            label="Study activity"
            side={{ value: d.heatmap.longestStreak, text: 'longest streak (days)' }}
          />
        )}
      </Loader>
    </Card>
  )
}

export function ClassActivityWidget() {
  const state = useApi(dashboardApi.lecturer, [])
  return (
    <Card title="Class activity" icon={Flame}>
      <Loader state={state}>
        {(d) => (
          <Heatmap
            weeks={d.activity.weeks}
            unit="activities"
            label="Class activity"
            side={{ value: d.activity.activeStudentsWeek, text: 'students active this week' }}
          />
        )}
      </Loader>
    </Card>
  )
}

/* ---------- Quick create (lecturer) ---------- */

const creates: { label: string; hint: string; to: string; icon: LucideIcon; tone: string }[] = [
  {
    label: 'Upload material',
    hint: 'PDF, slides, video',
    to: '/lecturer/materials',
    icon: Upload,
    tone: 'blue',
  },
  { label: 'Create exam', hint: 'MCQ or structured', to: '/lecturer/exams', icon: FilePlus2, tone: 'cyan' },
  {
    label: 'AI questions',
    hint: 'Draft from your notes',
    to: '/lecturer/questions/ai',
    icon: Wand2,
    tone: 'violet',
  },
  { label: 'Announcement', hint: 'Tell your class', to: '/announcements', icon: Megaphone, tone: 'amber' },
]

export function QuickCreateWidget() {
  return (
    <Card title="Create something" icon={Sparkles}>
      <div className="qc-grid">
        {creates.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.07, ease }}
          >
            <Link to={c.to} className={`qc-tile qc-${c.tone}`}>
              <span className="qc-icon">
                <c.icon size={18} />
              </span>
              <strong>{c.label}</strong>
              <small>{c.hint}</small>
            </Link>
          </motion.div>
        ))}
      </div>
    </Card>
  )
}

/* ---------- Needs your attention (admin) ---------- */

export function PendingTasksWidget() {
  const state = useApi(dashboardApi.admin, [])
  return (
    <Card title="Needs attention" icon={ClipboardList}>
      <Loader state={state}>
        {(d) => (
          <div className="pt-list">
            {d.attention.map((t, i) => (
              <motion.div
                key={t.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08, ease }}
              >
                <Link to={t.to} className={`pt-item pt-${t.tone}`}>
                  <span className="pt-count">{t.count}</span>
                  <span className="pt-label">{t.label}</span>
                  <ArrowRight size={15} className="pt-go" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </Loader>
    </Card>
  )
}

/* ---------- Live activity feed (admin) ---------- */

const liveIcon: Record<AdminDashboard['live'][number]['kind'], LucideIcon> = {
  join: UserPlus,
  exam: ClipboardList,
  upload: Upload,
  badge: Award,
  payment: CreditCard,
}

/** The newest events on LearnX. The list slowly rotates so the card feels alive. */
function LiveList({ events }: { events: AdminDashboard['live'] }) {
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

export function LiveActivityWidget() {
  const state = useApi(dashboardApi.admin, [])
  return (
    <Card
      title={
        <span className="live-title">
          Live activity{' '}
          <span className="live-pill">
            <Radio size={12} />
            Live
          </span>
        </span>
      }
      icon={Radio}
    >
      <Loader state={state}>{(d) => <LiveList events={d.live} />}</Loader>
    </Card>
  )
}
