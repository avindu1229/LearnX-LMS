import { Logo } from '../../../components/Logo'
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from 'motion/react'
import {
  ArrowRight,
  BookOpen,
  ChartColumn,
  Check,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Languages,
  Presentation,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCog,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

const ease = [0.22, 1, 0.36, 1] as const
const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease },
}

const features = [
  {
    icon: Sparkles,
    tone: 'violet',
    ai: true,
    title: 'AI tutor',
    text: 'Ask anything about your lessons and get answers taken from your own course materials, day or night.',
  },
  {
    icon: ClipboardCheck,
    tone: 'blue',
    title: 'Online assessments',
    text: 'Timed exams and quizzes with automatic marking and clear, fair results.',
  },
  {
    icon: ChartColumn,
    tone: 'cyan',
    title: 'Smart analytics',
    text: 'See your strong and weak topics, and get a “what should I study now?” plan.',
  },
  {
    icon: Trophy,
    tone: 'amber',
    title: 'Competitions & badges',
    text: 'Earn XP, keep your streak alive and climb the leaderboard with your classmates.',
  },
  {
    icon: Languages,
    tone: 'pink',
    title: 'Learn in your language',
    text: 'Study in English, සිංහල or Singlish. The AI tutor answers in the language you use.',
  },
  {
    icon: ShieldCheck,
    tone: 'green',
    title: 'Safe and secure',
    text: 'Protected accounts, admin-approved lecturers and full sign-in history.',
  },
] as const

const roles = [
  {
    key: 'student',
    icon: GraduationCap,
    label: 'Students',
    short: 'Learn, practise and grow',
    title: 'Everything you need to study well',
    items: [
      'Your courses, lessons and materials',
      'AI tutor in English and Sinhala',
      'Exams with instant results',
      'Study streaks, XP and badges',
      'Personal weak-topic study plan',
      'Easy course registration',
    ],
  },
  {
    key: 'lecturer',
    icon: Presentation,
    label: 'Lecturers',
    short: 'Teach and track your class',
    title: 'Teach more, mark less',
    items: [
      'Upload lessons and materials',
      'Question bank with AI drafts',
      'Auto-marked exams',
      'Class insights by topic',
      'Announcements to students',
      'Marking queue for written answers',
    ],
  },
  {
    key: 'admin',
    icon: UserCog,
    label: 'Administrators',
    short: 'Run the whole platform',
    title: 'Full control, at a glance',
    items: [
      'Users and lecturer approvals',
      'Courses and subjects',
      'Payment verification',
      'Security and sign-in activity',
      'Platform statistics',
      'Role-based access everywhere',
    ],
  },
] as const

const steps = [
  {
    title: 'Create your free account',
    text: 'Sign up with your email. Your student ID is created for you automatically.',
  },
  {
    title: 'Join your courses',
    text: 'Pick your subjects and get lessons, materials and exams in one place.',
  },
  {
    title: 'Learn with AI by your side',
    text: 'Ask the AI tutor, take quizzes and watch your progress grow every week.',
  },
]

export function LandingPage() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 10))

  return (
    <div className="lp">
      <div className={`lp-nav-wrap ${scrolled ? 'scrolled' : ''}`}>
        <nav className="lp-section lp-nav">
          <Link to="/" className="brand">
            <Logo />
          </Link>
          <div className="lp-links">
            <a href="#features">Features</a>
            <a href="#roles">For you</a>
            <a href="#how">How it works</a>
          </div>
          <div className="page-actions">
            <Link className="btn btn-ghost" to="/login">
              Sign in
            </Link>
            <Link className="btn btn-primary" to="/register">
              Get started
            </Link>
          </div>
        </nav>
      </div>

      {/* Hero */}
      <header className="lp-hero">
        <div className="lp-grid-bg" />
        <motion.div
          className="lp-blob"
          style={{ width: 460, height: 460, background: 'rgb(47 84 235 / 0.22)', left: -140, top: -120 }}
          animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="lp-blob"
          style={{ width: 380, height: 380, background: 'rgb(6 182 212 / 0.18)', right: -100, top: 40 }}
          animate={{ x: [0, -30, 0], y: [0, 40, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="lp-blob"
          style={{ width: 280, height: 280, background: 'rgb(245 158 11 / 0.14)', left: '40%', bottom: -120 }}
          animate={{ x: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="lp-section lp-hero-grid">
          <div>
            <motion.span
              className="eyebrow"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease }}
            >
              <span className="eyebrow-dot">
                <Sparkles size={13} />
              </span>{' '}
              AI-powered learning, made for Sri Lanka
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease, delay: 0.08 }}
            >
              Learn smarter.
              <br />
              Score higher.
              <br />
              <span className="gradient-text">With AI by your side.</span>
            </motion.h1>
            <motion.p
              className="lead"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease, delay: 0.18 }}
            >
              LearnX brings your courses, exams, progress and a personal AI tutor together in one calm,
              focused place. For students, lecturers and administrators.
            </motion.p>
            <motion.div
              className="lp-cta"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease, delay: 0.28 }}
            >
              <Link className="btn btn-primary" to="/register">
                Create free account <ArrowRight size={18} />
              </Link>
              <Link className="btn btn-secondary" to="/login">
                I already have an account
              </Link>
            </motion.div>
            <motion.div
              className="lp-trust"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <span>
                <Check size={16} /> Free for students
              </span>
              <span>
                <Check size={16} /> English & සිංහල
              </span>
              <span>
                <Check size={16} /> Secure accounts
              </span>
            </motion.div>
          </div>
          <HeroMockup />
        </div>
      </header>

      {/* Highlights strip */}
      <section className="lp-strip">
        <div className="lp-section lp-strip-inner">
          {[
            ['3', 'dashboards: student, lecturer, admin'],
            ['24/7', 'AI tutor that knows your course'],
            ['3', 'languages: English, සිංහල, Singlish'],
            ['100%', 'online: learn from anywhere'],
          ].map(([big, small], i) => (
            <motion.div
              key={small}
              className="lp-strip-item"
              {...reveal}
              transition={{ ...reveal.transition, delay: i * 0.08 }}
            >
              <b className="gradient-text">{big}</b>
              <span>{small}</span>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="lp-block">
        <div className="lp-section">
          <motion.div className="lp-head" {...reveal}>
            <span className="lp-kicker">Features</span>
            <h2>One platform. Everything for learning.</h2>
            <p>
              Built around how Sri Lankan students actually study, with AI that helps instead of distracts.
            </p>
          </motion.div>
          <div className="lp-features">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className={`lp-feature ${'ai' in f ? 'ai' : ''}`}
                {...reveal}
                transition={{ ...reveal.transition, delay: (i % 3) * 0.08 }}
              >
                <span className={`lp-feature-icon tone-${f.tone}`}>
                  <f.icon size={22} />
                </span>
                <h3>
                  {f.title}{' '}
                  {'ai' in f ? (
                    <span className="badge badge-violet" style={{ marginLeft: 4 }}>
                      AI
                    </span>
                  ) : null}
                </h3>
                <p>{f.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="lp-block" style={{ paddingTop: 0 }}>
        <div className="lp-section">
          <motion.div className="lp-head" {...reveal}>
            <span className="lp-kicker">Made for everyone</span>
            <h2>The right tools for every role</h2>
          </motion.div>
          <RoleTabs />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="lp-block" style={{ paddingTop: 0 }}>
        <div className="lp-section">
          <motion.div className="lp-head" {...reveal}>
            <span className="lp-kicker">How it works</span>
            <h2>Start learning in three steps</h2>
          </motion.div>
          <div className="lp-steps">
            {steps.map((s, i) => (
              <motion.div
                key={s.title}
                className="lp-step"
                {...reveal}
                transition={{ ...reveal.transition, delay: i * 0.1 }}
              >
                <span className="lp-step-num">{i + 1}</span>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>{s.title}</h3>
                <p>{s.text}</p>
              </motion.div>
            ))}
          </div>
          <motion.div className="lp-lang" style={{ marginTop: '2.5rem' }} {...reveal}>
            <span>English</span>
            <span>සිංහල</span>
            <span>Singlish</span>
          </motion.div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="lp-section" style={{ paddingBottom: '2rem' }}>
        <motion.div className="lp-final" {...reveal}>
          <motion.div
            className="lp-blob"
            style={{ width: 300, height: 300, background: 'rgb(6 182 212 / 0.35)', right: -60, top: -120 }}
            animate={{ x: [0, -30, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="lp-blob"
            style={{ width: 240, height: 240, background: 'rgb(245 158 11 / 0.25)', left: -60, bottom: -120 }}
            animate={{ x: [0, 30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <h2 style={{ position: 'relative' }}>Ready to learn smarter?</h2>
          <p style={{ position: 'relative' }}>
            Create your free LearnX account in under a minute and meet your AI tutor today.
          </p>
          <div
            className="lp-cta"
            style={{ marginTop: '0.5rem', justifyContent: 'center', position: 'relative' }}
          >
            <Link className="btn btn-primary" to="/register">
              Create free account <ArrowRight size={18} />
            </Link>
            <Link className="btn btn-secondary" to="/login">
              Sign in
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="lp-section lp-footer">
        <span className="brand">
          <Logo />
        </span>
        <span>© {new Date().getFullYear()} LearnX · A university software project</span>
      </footer>
    </div>
  )
}

/** The animated product preview on the right of the hero. */
function HeroMockup() {
  return (
    <motion.div
      className="mock"
      initial={{ opacity: 0, y: 30, rotate: 1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.9, ease, delay: 0.2 }}
      aria-hidden
    >
      <div className="mock-window">
        <div className="mock-side">
          <i className="on" />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="mock-body">
          <div className="mock-banner">
            <small>TUESDAY</small>Good morning, Nethmi 👋
          </div>
          <div className="mock-row">
            <div className="mock-tile">
              Courses<b>5</b>
            </div>
            <div className="mock-tile">
              Avg score<b>78%</b>
            </div>
            <div className="mock-tile">
              Streak<b>🔥 7</b>
            </div>
          </div>
          <div className="mock-bars">
            {[40, 65, 50, 80, 70, 95, 75].map((h, i) => (
              <motion.span
                key={i}
                initial={{ height: 0 }}
                animate={{ height: `${h}%` }}
                transition={{ duration: 0.8, ease, delay: 0.6 + i * 0.07 }}
              />
            ))}
          </div>
        </div>
      </div>

      <motion.div
        className="float-card"
        style={{ left: -10, top: 0 }}
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="float-icon tone-amber">
          <Flame size={18} />
        </span>
        <div>
          <strong>7-day streak!</strong>
          <small>Keep it going</small>
        </div>
      </motion.div>
      <motion.div
        className="float-card"
        style={{ right: 0, top: 70 }}
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      >
        <span className="float-icon tone-green">
          <Trophy size={18} />
        </span>
        <div>
          <strong>#3 on leaderboard</strong>
          <small>Combined Maths</small>
        </div>
      </motion.div>
      <motion.div
        className="float-card"
        style={{ left: -24, bottom: 60 }}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <span className="float-icon tone-blue">
          <BookOpen size={18} />
        </span>
        <div>
          <strong>Lesson complete</strong>
          <small>Calculus · Week 4</small>
        </div>
      </motion.div>
      <AiBubble />
    </motion.div>
  )
}

const answers = [
  'A derivative tells you how fast something changes. Think of it as the slope at one point.',
  'ව්‍යුත්පන්නය යනු යම් දෙයක් වෙනස් වන වේගයයි.',
]

/** A mini AI chat that "types" its answer. */
function AiBubble() {
  const [which, setWhich] = useState(0)
  const [shown, setShown] = useState(0)
  const text = answers[which]

  useEffect(() => {
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n < text.length) return n + 1
        return n
      })
    }, 35)
    const next = window.setTimeout(
      () => {
        setWhich((w) => (w + 1) % answers.length)
        setShown(0)
      },
      text.length * 35 + 3500,
    )
    return () => {
      window.clearInterval(id)
      window.clearTimeout(next)
    }
  }, [text])

  return (
    <motion.div
      className="ai-bubble"
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease, delay: 0.9 }}
    >
      <div className="ai-head">
        <Sparkles size={14} /> LearnX AI tutor
      </div>
      <div className="ai-q">{which === 0 ? 'What is a derivative?' : 'සිංහලෙන් කියන්න'}</div>
      <div className="ai-a">
        {text.slice(0, shown)}
        <span className="caret" />
      </div>
    </motion.div>
  )
}

function RoleTabs() {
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
