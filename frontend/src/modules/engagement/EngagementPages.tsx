import {
  Award,
  Compass,
  Flame,
  Footprints,
  Layers,
  Megaphone,
  Pencil,
  Plus,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCurrentUser } from '../../app/AuthContext'
import { BarCompare, Donut } from '../../components/charts'
import { Modal, Tabs } from '../../components/Modal'
import { Stagger, StaggerItem } from '../../components/motion'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  Pagination,
  SelectField,
  StatCard,
  TextArea,
  TextField,
} from '../../components/ui'
import { formatDate, formatDateTime } from '../../lib/format'
import { notify } from '../../lib/notify'
import { errorMessage, useApi } from '../../lib/useApi'
import { coursesApi } from '../courses/api'
import { engagementApi, type Announcement, type BadgeItem } from './api'

const badgeIcons: Record<string, LucideIcon> = {
  footprints: Footprints,
  flame: Flame,
  trophy: Trophy,
  compass: Compass,
  'trending-up': TrendingUp,
  layers: Layers,
}

function BadgeTile({ b }: { b: BadgeItem }) {
  const Icon = badgeIcons[b.icon] ?? Award
  const pct = b.progress.target ? Math.round((b.progress.current / b.progress.target) * 100) : 0
  return (
    <div className={`badge-tile ${b.earned ? 'earned' : ''}`} title={b.description}>
      <span className="badge-medal">
        <Icon size={22} />
      </span>
      <strong>{b.name}</strong>
      <small className="muted">{b.description}</small>
      {b.earned ? (
        <small className="badge-earned">Earned {b.earnedAt ? formatDate(b.earnedAt) : ''}</small>
      ) : (
        <div className="mini-bar" aria-label={`${b.progress.current} of ${b.progress.target}`}>
          <span style={{ width: `${pct}%` }} />
          <small>
            {b.progress.current}/{b.progress.target}
          </small>
        </div>
      )}
    </div>
  )
}

/** 12 weeks of learning days, like a GitHub contribution grid. Darker = more activities that day. */
function StreakGrid({ days }: { days: { date: string; activities: number }[] }) {
  const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : 3)
  return (
    <div className="streak-grid" role="img" aria-label="Learning days in the last 12 weeks">
      {days.map((d) => (
        <span
          key={d.date}
          className={`streak-cell l${level(d.activities)}`}
          title={`${formatDate(d.date)}: ${d.activities} activities`}
        />
      ))}
    </div>
  )
}

export function AchievementsPage() {
  const eng = useApi(engagementApi.engagement, [])
  const badges = useApi(engagementApi.badges, [])
  const streak = useApi(() => engagementApi.streak(84), [])
  const [page, setPage] = useState(1)
  const history = useApi(() => engagementApi.points(page), [page])
  return (
    <>
      <PageHeader
        title="Achievements"
        subtitle="You earn XP for learning: reading materials, practising, using flashcards and finishing exams."
      />
      <Loader state={eng}>
        {(e) => (
          <Stagger className="grid-3" style={{ marginBottom: '1rem' }}>
            <StaggerItem>
              <StatCard
                label="Total XP"
                value={e.xp}
                icon={Zap}
                tone="violet"
                hint={`${e.xpThisWeek} XP this week`}
              />
            </StaggerItem>
            <StaggerItem>
              <div className="stat stat-blue">
                <div className="stat-top">
                  <span className="stat-label">Level {e.level}</span>
                  <span className="stat-icon">
                    <Star size={17} />
                  </span>
                </div>
                <strong className="stat-value">
                  {e.levelProgress.current}
                  <small className="muted"> / {e.levelProgress.target} XP</small>
                </strong>
                <div className="mini-bar">
                  <span
                    style={{
                      width: `${Math.min(100, (e.levelProgress.current / Math.max(1, e.levelProgress.target)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Study streak"
                value={e.currentStreak}
                suffix=" days"
                icon={Flame}
                tone="amber"
                hint={`Best: ${e.longestStreak} days`}
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Badges"
                value={`${e.badgesEarned} / ${e.badgesTotal}`}
                icon={Award}
                tone="green"
              />
            </StaggerItem>
          </Stagger>
        )}
      </Loader>
      <div className="grid-2">
        <Card title="Badges" icon={Award}>
          <Loader state={badges}>
            {(rows) => (
              <div className="badge-grid">
                {rows.map((b) => (
                  <BadgeTile key={b.id} b={b} />
                ))}
              </div>
            )}
          </Loader>
        </Card>
        <div className="stack">
          <Card title="Learning days (last 12 weeks)" icon={Flame}>
            <Loader state={streak}>
              {(s) => (
                <>
                  <StreakGrid days={s.days} />
                  <p className="muted">
                    A day counts when you do at least one learning activity (Sri Lanka time).
                  </p>
                </>
              )}
            </Loader>
          </Card>
          <Card title="XP history" icon={Zap}>
            <Loader state={history}>
              {(h) =>
                h.items.length === 0 ? (
                  <EmptyState title="No XP yet">
                    Open a material or practise a topic to earn your first XP.
                  </EmptyState>
                ) : (
                  <>
                    <ul className="list">
                      {h.items.map((p) => (
                        <li key={p.id}>
                          <div className="list-main">
                            <strong>{p.description}</strong>
                            <small className="muted">{formatDateTime(p.createdAt)}</small>
                          </div>
                          <Badge value="AI" label={`+${p.points} XP`} />
                        </li>
                      ))}
                    </ul>
                    <Pagination page={h.page} pageSize={h.pageSize} total={h.total} onPage={setPage} />
                  </>
                )
              }
            </Loader>
          </Card>
        </div>
      </div>
    </>
  )
}

export function LeaderboardPage() {
  const courses = useApi(coursesApi.mine, [])
  const [courseId, setCourseId] = useState(0)
  const [period, setPeriod] = useState<'WEEK' | 'MONTH' | 'ALL'>('WEEK')
  const cid = courseId || courses.data?.[0]?.id || 0
  const board = useApi(
    () => (cid ? engagementApi.leaderboard(cid, period) : Promise.resolve(null)),
    [cid, period],
  )
  return (
    <>
      <PageHeader
        title="Leaderboard"
        subtitle="Ranked by XP earned in this course. Only first names and initials are shown, never marks."
      />
      <Card>
        <div className="row-between" style={{ alignItems: 'end', marginBottom: '1rem' }}>
          <SelectField label="Course" value={cid} onChange={(e) => setCourseId(Number(e.target.value))}>
            {(courses.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </SelectField>
          <Tabs
            value={period}
            onChange={setPeriod}
            tabs={[
              { value: 'WEEK', label: 'This week' },
              { value: 'MONTH', label: 'This month' },
              { value: 'ALL', label: 'All time' },
            ]}
          />
        </div>
        {!cid && !courses.loading ? (
          <EmptyState title="No courses yet" icon={Trophy}>
            Register for a course to join its leaderboard.
          </EmptyState>
        ) : (
          <Loader state={board}>
            {(b) =>
              !b || b.entries.length === 0 ? (
                <EmptyState title="No XP yet in this period" icon={Trophy} />
              ) : (
                <>
                  <ol className="leaderboard">
                    {b.entries.map((e) => (
                      <li key={e.rank} className={e.isMe ? 'me' : undefined}>
                        <span className={`rank rank-${e.rank}`}>{e.rank}</span>
                        <span className="avatar-sm">{e.initials}</span>
                        <strong>
                          {e.displayName}
                          {e.isMe ? ' (you)' : ''}
                        </strong>
                        <span className="xp">{e.xp} XP</span>
                      </li>
                    ))}
                  </ol>
                  {b.me && !b.entries.some((e) => e.isMe) ? (
                    <p className="muted">
                      Your position: #{b.me.rank} with {b.me.xp} XP.
                    </p>
                  ) : null}
                </>
              )
            }
          </Loader>
        )}
      </Card>
    </>
  )
}

/* ---------- Announcements ---------- */

type Draft = {
  courseId: number
  title: string
  content: string
  priority: string
  expiresAt: string
  sendEmail: boolean
}

function AnnouncementForm({ initial, onSaved }: { initial?: Announcement; onSaved: () => void }) {
  const user = useCurrentUser()
  const courses = useApi(coursesApi.mine, [])
  const [v, setV] = useState<Draft>(() => ({
    courseId: initial?.courseId ?? 0,
    title: initial?.title ?? '',
    content: initial?.content ?? '',
    priority: initial?.priority ?? 'NORMAL',
    expiresAt: initial?.expiresAt ? initial.expiresAt.slice(0, 10) : '',
    sendEmail: false,
  }))
  const [busy, setBusy] = useState(false)
  const courseId = v.courseId || (user.role === 'admin' ? 0 : courses.data?.[0]?.id || 0)
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const body = {
      courseId: courseId || null,
      title: v.title,
      content: v.content,
      priority: v.priority,
      expiresAt: v.expiresAt ? new Date(v.expiresAt).toISOString() : null,
      sendEmail: v.sendEmail,
    }
    try {
      if (initial) await engagementApi.updateAnnouncement(initial.id, body)
      else await engagementApi.createAnnouncement(body)
      notify.success(initial ? 'Announcement updated' : 'Announcement published. Students were notified.')
      onSaved()
    } catch (err) {
      notify.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="stack" onSubmit={save}>
      {initial ? null : (
        <SelectField
          label="Who sees it"
          value={courseId}
          onChange={(e) => setV({ ...v, courseId: Number(e.target.value) })}
        >
          {user.role === 'admin' ? <option value={0}>Everyone on LearnX</option> : null}
          {(courses.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              Students of {c.title}
            </option>
          ))}
        </SelectField>
      )}
      <TextField
        label="Title"
        value={v.title}
        onChange={(e) => setV({ ...v, title: e.target.value })}
        required
        minLength={3}
        maxLength={150}
      />
      <TextArea
        label="Message"
        value={v.content}
        onChange={(e) => setV({ ...v, content: e.target.value })}
        required
        minLength={3}
        maxLength={5000}
        rows={5}
      />
      <div className="row">
        <SelectField
          label="Priority"
          value={v.priority}
          onChange={(e) => setV({ ...v, priority: e.target.value })}
        >
          <option value="NORMAL">Normal</option>
          <option value="IMPORTANT">Important</option>
          <option value="URGENT">Urgent</option>
        </SelectField>
        <TextField
          label="Hide after (optional)"
          type="date"
          value={v.expiresAt}
          onChange={(e) => setV({ ...v, expiresAt: e.target.value })}
        />
      </div>
      <Button loading={busy}>{initial ? 'Save changes' : 'Publish'}</Button>
    </form>
  )
}

export function AnnouncementsPage() {
  const user = useCurrentUser()
  const [page, setPage] = useState(1)
  const state = useApi(() => engagementApi.announcements(page), [page])
  const [editing, setEditing] = useState<Announcement | 'new' | null>(null)
  const canPost = user.role !== 'student'
  const remove = async (a: Announcement) => {
    if (!window.confirm(`Delete "${a.title}"?`)) return
    try {
      await engagementApi.deleteAnnouncement(a.id)
      notify.success('Deleted')
      state.reload()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  return (
    <>
      <PageHeader
        title="Announcements"
        subtitle={
          canPost
            ? 'Post news to the students of your courses. They get a notification.'
            : 'News from your lecturers and the LearnX team.'
        }
        actions={
          canPost ? (
            <Button onClick={() => setEditing('new')}>
              <Plus size={16} />
              New announcement
            </Button>
          ) : null
        }
      />
      <Loader state={state}>
        {(data) =>
          data.items.length === 0 ? (
            <Card>
              <EmptyState title="No announcements yet" icon={Megaphone} />
            </Card>
          ) : (
            <Stagger className="stack">
              {data.items.map((a) => (
                <StaggerItem key={a.id}>
                  <Card
                    title={
                      <>
                        {a.title} {a.priority !== 'NORMAL' ? <Badge value={a.priority} /> : null}
                      </>
                    }
                    icon={Megaphone}
                    actions={
                      a.canEdit ? (
                        <span className="row">
                          <Button variant="ghost" className="btn-sm" onClick={() => setEditing(a)}>
                            <Pencil size={14} />
                            Edit
                          </Button>
                          <Button variant="ghost" className="btn-sm" onClick={() => remove(a)}>
                            <Trash2 size={14} />
                            Delete
                          </Button>
                        </span>
                      ) : null
                    }
                  >
                    <p style={{ whiteSpace: 'pre-wrap', marginTop: 0 }}>{a.content}</p>
                    <small className="muted">
                      {a.courseTitle ?? 'Everyone'} · {a.author.fullName} · {formatDateTime(a.publishedAt)}
                      {a.expiresAt ? ` · until ${formatDate(a.expiresAt)}` : ''}
                    </small>
                  </Card>
                </StaggerItem>
              ))}
              <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
            </Stagger>
          )
        }
      </Loader>
      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'New announcement' : 'Edit announcement'}
        onClose={() => setEditing(null)}
      >
        {editing !== null ? (
          <AnnouncementForm
            initial={editing === 'new' ? undefined : editing}
            onSaved={() => {
              setEditing(null)
              state.reload()
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}

export function AdminEngagementPage() {
  const state = useApi(engagementApi.adminEngagement, [])
  return (
    <>
      <PageHeader
        title="Engagement"
        subtitle="How actively students are learning across LearnX, from XP, streaks and badges."
      />
      <Loader state={state}>
        {(d) => (
          <div className="stack">
            <div className="grid-3">
              <StatCard
                label="Active learners (7 days)"
                value={d.activeLearnersWeek}
                icon={Users}
                tone="blue"
              />
              <StatCard label="XP earned (7 days)" value={d.xpAwardedWeek} icon={Zap} tone="violet" />
              <StatCard
                label="Badges earned (7 days)"
                value={d.badgesAwardedWeek}
                icon={Award}
                tone="green"
              />
            </div>
            <div className="grid-2">
              <Card title="Current study streaks" icon={Flame}>
                <BarCompare
                  data={d.streakBuckets.map((b) => ({ label: b.label, students: b.count }))}
                  xKey="label"
                  series={[{ key: 'students', label: 'Students' }]}
                />
              </Card>
              <Card title="Most earned badges" icon={Trophy}>
                {d.topBadges.every((b) => b.count === 0) ? (
                  <EmptyState title="No badges earned yet" />
                ) : (
                  <Donut
                    data={d.topBadges
                      .filter((b) => b.count > 0)
                      .map((b) => ({ name: b.name, value: b.count }))}
                    centerLabel="badges"
                  />
                )}
              </Card>
            </div>
          </div>
        )}
      </Loader>
    </>
  )
}

/* ---------- Dashboard widgets ---------- */

export function BadgesWidget() {
  const eng = useApi(engagementApi.engagement, [])
  const badges = useApi(engagementApi.badges, [])
  return (
    <Card title="My badges" icon={Award} actions={<Link to="/student/achievements">All achievements</Link>}>
      <Loader state={eng}>
        {(e) => (
          <div className="row" style={{ marginBottom: '0.75rem' }}>
            <Badge value="AI" label={`${e.xp} XP · Level ${e.level}`} />
            <Badge value="PENDING" label={`${e.currentStreak}-day streak`} />
          </div>
        )}
      </Loader>
      <Loader state={badges}>
        {(rows) => (
          <div className="badge-grid compact">
            {rows.slice(0, 6).map((b) => (
              <BadgeTile key={b.id} b={b} />
            ))}
          </div>
        )}
      </Loader>
    </Card>
  )
}

export function LeaderboardWidget() {
  const courses = useApi(coursesApi.mine, [])
  const cid = courses.data?.[0]?.id ?? 0
  const board = useApi(() => (cid ? engagementApi.leaderboard(cid, 'WEEK') : Promise.resolve(null)), [cid])
  return (
    <Card
      title="Leaderboard this week"
      icon={Trophy}
      actions={<Link to="/student/leaderboard">See all</Link>}
    >
      {!cid && !courses.loading ? (
        <EmptyState title="Join a course to compete" />
      ) : (
        <Loader state={board}>
          {(b) =>
            !b || b.entries.length === 0 ? (
              <EmptyState title="No XP yet this week" />
            ) : (
              <ol className="leaderboard">
                {b.entries.slice(0, 5).map((e) => (
                  <li key={e.rank} className={e.isMe ? 'me' : undefined}>
                    <span className={`rank rank-${e.rank}`}>{e.rank}</span>
                    <span className="avatar-sm">{e.initials}</span>
                    <strong>
                      {e.displayName}
                      {e.isMe ? ' (you)' : ''}
                    </strong>
                    <span className="xp">{e.xp} XP</span>
                  </li>
                ))}
              </ol>
            )
          }
        </Loader>
      )}
    </Card>
  )
}
