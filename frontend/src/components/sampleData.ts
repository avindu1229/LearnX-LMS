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
