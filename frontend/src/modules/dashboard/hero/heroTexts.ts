import type { Role } from '../../../app/types'

/** The lines and buttons for each role. */
export const text: Record<
  Role,
  { lines: string[]; actions: { label: string; to: string; kind: 'primary' | 'secondary' | 'ai' }[] }
> = {
  student: {
    lines: [
      'Pick up where you left off. Your courses, exams and progress are all here.',
      'Tip: 25 focused minutes beat 2 hours of scrolling. Try one practice quiz today.',
      'Stuck on a topic? The AI tutor explains it in English or Sinhala.',
    ],
    actions: [
      { label: 'Continue learning', to: '/courses', kind: 'primary' },
      { label: 'Ask the AI tutor', to: '/ai-tutor', kind: 'ai' },
    ],
  },
  lecturer: {
    lines: [
      'See how your classes are doing, what needs marking and which topics need attention.',
      'Tip: let AI draft questions from your notes, then review and publish.',
      'Students learn faster when feedback comes within 48 hours.',
    ],
    actions: [
      { label: 'My courses', to: '/courses', kind: 'primary' },
      { label: 'Generate questions with AI', to: '/lecturer/questions/ai', kind: 'ai' },
    ],
  },
  admin: {
    lines: [
      'Platform health, users and security at a glance.',
      'Tip: review lecturer approvals daily so new courses go live faster.',
      'All core services are being watched. You will see problems here first.',
    ],
    actions: [
      { label: 'Manage users', to: '/admin/users', kind: 'primary' },
      { label: 'Lecturer approvals', to: '/admin/lecturers/pending', kind: 'secondary' },
    ],
  },
}
