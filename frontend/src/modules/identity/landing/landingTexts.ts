import { ChartColumn, ClipboardCheck, Languages, ShieldCheck, Sparkles, Trophy } from 'lucide-react'

/** The texts of the feature cards. */
export const features = [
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
