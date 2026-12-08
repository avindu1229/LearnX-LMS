import { CalendarClock, ClipboardList, FileQuestionMark, PenLine } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { placeholderWidget } from '../../components/PlaceholderWidget'

/** Module 3 — Assessment (owner: M3). Replace the ComingSoon pages with real ones. */
export const assessmentModule: AppModule = {
  name: 'Assessment',
  routes: [
    { path: '/student/exams', element: <ComingSoon title="My exams" owner="Module 3">Upcoming exams, attempts and results.</ComingSoon>, roles: ['student'] },
    { path: '/lecturer/questions', element: <ComingSoon title="Question bank" owner="Module 3">Create questions and review AI drafts.</ComingSoon>, roles: ['lecturer'] },
    { path: '/lecturer/exams', element: <ComingSoon title="Exams" owner="Module 3">Build exams, mark answers and release results.</ComingSoon>, roles: ['lecturer'] },
  ],
  nav: [
    { label: 'Exams', to: '/student/exams', roles: ['student'], icon: ClipboardList, group: 'Learning' },
    { label: 'Question bank', to: '/lecturer/questions', roles: ['lecturer'], icon: FileQuestionMark, group: 'Teaching' },
    { label: 'Exams', to: '/lecturer/exams', roles: ['lecturer'], icon: ClipboardList, group: 'Teaching' },
  ],
  widgets: [
    { id: 'upcoming-exams', roles: ['student'], component: placeholderWidget('Upcoming exams', 'Module 3', 'Your next exams will appear here.', { preview: 'exams', icon: CalendarClock }), order: 20 },
    { id: 'marking-queue', roles: ['lecturer'], component: placeholderWidget('Marking queue', 'Module 3', 'Answers waiting for manual marking.', { preview: 'queue', icon: PenLine }), order: 20 },
  ],
}
