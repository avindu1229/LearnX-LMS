/**
 * EXAMPLE numbers for dashboard previews, used until each module connects its real API.
 * Anything that uses these must show a "Sample" tag, so nobody mistakes them for real data.
 * When your module is ready, replace the sample with a useApi(...) call and delete it from here.
 */
export const sampleStudyWeek = [
  { day: 'Mon', hours: 1.5 }, { day: 'Tue', hours: 2.2 }, { day: 'Wed', hours: 1.1 }, { day: 'Thu', hours: 2.8 },
  { day: 'Fri', hours: 2.1 }, { day: 'Sat', hours: 3.4 }, { day: 'Sun', hours: 2.6 },
]

export const sampleTopicScores = [
  { topic: 'Algebra', score: 78 }, { topic: 'Calculus', score: 54 }, { topic: 'Statistics', score: 66 },
  { topic: 'Geometry', score: 82 }, { topic: 'Vectors', score: 47 },
]

export const sampleUpcomingExams = [
  { title: 'Calculus quiz 3', when: 'Tomorrow, 10:00' },
  { title: 'Statistics mid-term', when: 'Fri, 14:00' },
  { title: 'Algebra practice paper', when: 'Next Mon, 09:00' },
]

export const sampleMarkingQueue = [
  { title: 'Essay: Limits explained', count: 14 },
  { title: 'Structured Q: Probability', count: 9 },
  { title: 'Short answers: Vectors', count: 5 },
]

export const sampleSignIns = [
  { day: 'Mon', students: 120, lecturers: 18 }, { day: 'Tue', students: 142, lecturers: 21 },
  { day: 'Wed', students: 131, lecturers: 17 }, { day: 'Thu', students: 168, lecturers: 24 },
  { day: 'Fri', students: 155, lecturers: 22 }, { day: 'Sat', students: 98, lecturers: 9 },
  { day: 'Sun', students: 87, lecturers: 6 },
]

export const sampleLeaderboard = [
  { name: 'Nethmi P.', xp: 1840 }, { name: 'Kasun R.', xp: 1715 }, { name: 'You', xp: 1590, me: true },
  { name: 'Dilini S.', xp: 1420 }, { name: 'Ashan M.', xp: 1310 },
]

export const sampleBadges = [
  { label: 'First lesson', earned: true }, { label: '7-day streak', earned: true }, { label: 'Quiz master', earned: true },
  { label: 'Top 3', earned: false }, { label: 'AI explorer', earned: false }, { label: 'Perfect score', earned: false },
]

/* ---------- Dashboard (group lead) ---------- */

export const sampleLevel = { level: 7, xp: 1590, next: 2000, streak: 6 }

export const sampleWeekDays = [
  { day: 'M', done: true }, { day: 'T', done: true }, { day: 'W', done: true }, { day: 'T', done: true },
  { day: 'F', done: true }, { day: 'S', done: true }, { day: 'S', done: false, today: true },
] as { day: string; done: boolean; today?: boolean }[]

export const sampleHealth: { name: string; note: string; state: 'ok' | 'warn' }[] = [
  { name: 'API', note: '42 ms', state: 'ok' },
  { name: 'Database', note: 'healthy', state: 'ok' },
  { name: 'AI tutor', note: '61% used', state: 'warn' },
]

export const sampleContinue = {
  course: 'Combined Maths: Calculus', code: 'MAT', lesson: 'Limits and continuity', lessonNo: 4, of: 12, progress: 62, minutesLeft: 18,
  next: ['Derivatives from first principles', 'Chain rule practice'],
}

export type ScheduleItem = { time: string; title: string; meta: string; kind: 'class' | 'exam' | 'ai' | 'task'; state: 'done' | 'now' | 'later' }

export const sampleScheduleStudent: ScheduleItem[] = [
  { time: '08:30', title: 'Calculus live class', meta: 'Nimali Perera · Zoom', kind: 'class', state: 'done' },
  { time: '10:00', title: 'Calculus quiz 3', meta: '20 questions · 30 min', kind: 'exam', state: 'now' },
  { time: '14:00', title: 'AI practice: Vectors', meta: 'Your weakest topic', kind: 'ai', state: 'later' },
  { time: '19:00', title: 'Revise flashcards', meta: '24 cards due', kind: 'task', state: 'later' },
]

export const sampleScheduleLecturer: ScheduleItem[] = [
  { time: '08:30', title: 'Calculus live class', meta: 'MAT101 · 62 students', kind: 'class', state: 'done' },
  { time: '11:00', title: 'Mark: Limits essay', meta: '14 answers waiting', kind: 'task', state: 'now' },
  { time: '15:00', title: 'Physics revision class', meta: 'PHY110 · 48 students', kind: 'class', state: 'later' },
  { time: '17:00', title: 'Review AI-drafted questions', meta: '12 drafts', kind: 'ai', state: 'later' },
]

/** 16 weeks × 7 days of study minutes (deterministic, so it looks the same every time). */
export const sampleHeatmap: number[][] = Array.from({ length: 16 }, (_, w) =>
  Array.from({ length: 7 }, (_, d) => {
    const v = Math.sin(w * 1.7 + d * 2.3) * 0.5 + Math.cos(w * 0.6 - d) * 0.35 + w / 22
    return Math.max(0, Math.round(v * 4))
  }),
)

export const samplePendingTasks = [
  { label: 'Lecturer approvals', count: 4, to: '/admin/lecturers/pending', tone: 'amber' },
  { label: 'Payments to verify', count: 7, to: '/admin/payments', tone: 'blue' },
  { label: 'Suspended accounts', count: 2, to: '/admin/users?status=SUSPENDED', tone: 'red' },
] as const

export const sampleLiveEvents = [
  { who: 'Kasun R.', what: 'joined Physics: Mechanics', kind: 'join' },
  { who: 'Dilini S.', what: 'finished Calculus quiz 3 · 88%', kind: 'exam' },
  { who: 'Nimali Perera', what: 'uploaded "Limits worksheet"', kind: 'upload' },
  { who: 'Ashan M.', what: 'asked the AI tutor about vectors', kind: 'ai' },
  { who: 'Nethmi P.', what: 'earned the 7-day streak badge', kind: 'badge' },
  { who: 'R. Fernando', what: 'created ICT: Programming basics', kind: 'upload' },
] as const
