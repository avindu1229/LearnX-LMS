/**
 * Livelier dashboard cards (owned by the group lead).
 * They show SAMPLE data (with a "Sample" tag) until the module that owns the data provides a real API.
 */
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight, Award, BookOpenCheck, CalendarClock, CircleCheck, ClipboardList, FilePlus2, Flame, GraduationCap, Megaphone,
  PlayCircle, Radio, Sparkles, Upload, UserPlus, Wand2, type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  sampleContinue, sampleHeatmap, sampleLiveEvents, samplePendingTasks, sampleScheduleLecturer, sampleScheduleStudent, type ScheduleItem,
} from '../../components/sampleData'
import { Card, SampleTag } from '../../components/ui'
import { useApi } from '../../lib/useApi'
import { coursesApi } from '../courses/api'

const ease = [0.22, 1, 0.36, 1] as const

/* ---------- Continue learning (student) ---------- */

export function ContinueLearningWidget() {
  const mine = useApi(coursesApi.mine, [])
  const course = mine.data?.[0]?.title ?? sampleContinue.course
  const c = sampleContinue
  return (
    <Card title="Continue learning" icon={PlayCircle} actions={<SampleTag />} className="card-continue">
      <div className="cl-hero">
        <motion.div className="cl-thumb" whileHover={{ rotate: -4, scale: 1.05 }}>
          <BookOpenCheck size={26} />
        </motion.div>
        <div className="cl-info">
          <small className="muted">{course}</small>
          <strong>Lesson {c.lessonNo}: {c.lesson}</strong>
          <span className="muted">{c.minutesLeft} min left · lesson {c.lessonNo} of {c.of}</span>
        </div>
      </div>
      <div className="cl-progress">
        <div className="progress progress-lg"><motion.span initial={{ width: 0 }} animate={{ width: `${c.progress}%` }} transition={{ duration: 1.2, delay: 0.3, ease }} /></div>
        <span className="cl-pct">{c.progress}%</span>
      </div>
      <Link to="/courses" className="btn btn-primary btn-block btn-shine"><PlayCircle size={17} />Resume lesson</Link>
      <div className="cl-next">
        <small className="muted">Up next</small>
        {c.next.map((n, i) => (
          <div key={n} className="cl-next-item"><span>{c.lessonNo + i + 1}</span>{n}</div>
        ))}
      </div>
    </Card>
  )
}

/* ---------- Today's schedule (student + lecturer) ---------- */

const kindIcon: Record<ScheduleItem['kind'], LucideIcon> = { class: GraduationCap, exam: ClipboardList, ai: Sparkles, task: CircleCheck }

function Schedule({ items }: { items: ScheduleItem[] }) {
  return (
    <ol className="timeline">
      {items.map((it, i) => {
        const Icon = kindIcon[it.kind]
        return (
          <motion.li key={it.title} className={`tl-item tl-${it.state} tl-${it.kind}`}
            initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08, duration: 0.4, ease }}>
            <span className="tl-time">{it.time}</span>
            <span className="tl-dot"><Icon size={13} /></span>
            <div className="tl-body">
              <strong>{it.title}</strong>
              <small className="muted">{it.meta}</small>
            </div>
            {it.state === 'now' ? <span className="tl-now">Now</span> : it.state === 'done' ? <span className="tl-done">Done</span> : null}
          </motion.li>
        )
      })}
    </ol>
  )
}

export function TodayStudentWidget() {
  return <Card title="Today" icon={CalendarClock} actions={<SampleTag />}><Schedule items={sampleScheduleStudent} /></Card>
}

export function TodayLecturerWidget() {
  return <Card title="Today" icon={CalendarClock} actions={<SampleTag />}><Schedule items={sampleScheduleLecturer} /></Card>
}

/* ---------- Activity heatmap (student + lecturer) ---------- */

function Heatmap({ unit, label }: { unit: string; label: string }) {
  const total = useMemo(() => sampleHeatmap.flat().reduce((a, b) => a + b, 0), [])
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <div className="heat">
      <div className="heat-summary">
        <div><strong>{total}</strong><small className="muted">{unit} this term</small></div>
        <div><strong><Flame size={16} className="heat-flame" />11</strong><small className="muted">longest streak (days)</small></div>
      </div>
      <div className="heat-grid" role="img" aria-label={`${label}: ${total} ${unit} in the last 16 weeks`}>
        {sampleHeatmap.map((week, w) => (
          <div key={w} className="heat-col">
            {week.map((v, d) => (
              <motion.span key={d} className={`heat-cell l${Math.min(v, 4)}`} title={`${days[d]}, week ${w + 1}: ${v} ${unit}`}
                initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + w * 0.03 + d * 0.01, duration: 0.3 }} />
            ))}
          </div>
        ))}
      </div>
      <div className="heat-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((l) => <span key={l} className={`heat-cell l${l}`} />)}<span>More</span></div>
    </div>
  )
}

export function StudyHeatmapWidget() {
  return <Card title="Study activity" icon={Flame} actions={<SampleTag />}><Heatmap unit="hours" label="Study activity" /></Card>
}

export function ClassActivityWidget() {
  return <Card title="Class activity" icon={Flame} actions={<SampleTag />}><Heatmap unit="active hours" label="Class activity" /></Card>
}

/* ---------- Quick create (lecturer) ---------- */

const creates: { label: string; hint: string; to: string; icon: LucideIcon; tone: string }[] = [
  { label: 'Upload material', hint: 'PDF, slides, video', to: '/lecturer/materials', icon: Upload, tone: 'blue' },
  { label: 'Create exam', hint: 'MCQ or structured', to: '/lecturer/exams', icon: FilePlus2, tone: 'cyan' },
  { label: 'AI questions', hint: 'Draft from your notes', to: '/lecturer/questions/ai', icon: Wand2, tone: 'violet' },
  { label: 'Announcement', hint: 'Tell your class', to: '/announcements', icon: Megaphone, tone: 'amber' },
]

export function QuickCreateWidget() {
  return (
    <Card title="Create something" icon={Sparkles}>
      <div className="qc-grid">
        {creates.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07, ease }}>
            <Link to={c.to} className={`qc-tile qc-${c.tone}`}>
              <span className="qc-icon"><c.icon size={18} /></span>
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
  return (
    <Card title="Needs attention" icon={ClipboardList} actions={<SampleTag />}>
      <div className="pt-list">
        {samplePendingTasks.map((t, i) => (
          <motion.div key={t.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08, ease }}>
            <Link to={t.to} className={`pt-item pt-${t.tone}`}>
              <span className="pt-count">{t.count}</span>
              <span className="pt-label">{t.label}</span>
              <ArrowRight size={15} className="pt-go" />
            </Link>
          </motion.div>
        ))}
      </div>
    </Card>
  )
}

/* ---------- Live activity feed (admin) ---------- */

const liveIcon: Record<(typeof sampleLiveEvents)[number]['kind'], LucideIcon> = { join: UserPlus, exam: ClipboardList, upload: Upload, ai: Sparkles, badge: Award }

export function LiveActivityWidget() {
  const [start, setStart] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStart((s) => (s + 1) % sampleLiveEvents.length), 3500)
    return () => clearInterval(t)
  }, [])
  const shown = [0, 1, 2, 3].map((k) => ({ ...sampleLiveEvents[(start + k) % sampleLiveEvents.length], key: (start + k) % sampleLiveEvents.length }))
  return (
    <Card title={<span className="live-title">Live activity <span className="live-pill"><Radio size={12} />Live</span></span>} icon={Radio} actions={<SampleTag />}>
      <ul className="live-list">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((e) => {
            const Icon = liveIcon[e.kind]
            return (
              <motion.li key={e.key} layout initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4, ease }}>
                <span className={`live-ico live-${e.kind}`}><Icon size={14} /></span>
                <span><strong>{e.who}</strong> {e.what}</span>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </Card>
  )
}
