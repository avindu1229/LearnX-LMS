import { GraduationCap, Presentation, UserCog } from 'lucide-react'

/** The texts for students, lecturers and admins. */
export const roles = [
  {
    key: 'student',
    icon: GraduationCap,
    label: 'Students',
    short: 'Learn, practise and grow',
    title: 'Everything you need to study well',
    link: '/register',
    button: 'Create a student account',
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
    link: '/register/lecturer',
    button: 'Apply as a lecturer',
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
    link: '/login',
    button: 'Sign in',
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
