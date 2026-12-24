import {
  Award,
  CalendarClock,
  ClipboardList,
  FileClock,
  FileQuestionMark,
  PenLine,
  Sparkles,
} from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ComingSoon'
import { ExamBuilderPage } from './exams/ExamBuilderPage'
import { ExamsPage } from './exams/ExamsPage'
import { MarkAttemptPage } from './marking/MarkAttemptPage'
import { MarkingPage } from './marking/MarkingPage'
import { MarkingQueueWidget } from './marking/MarkingQueueWidget'
import { AiQuestionsPage } from './aiQuestions/AiQuestionsPage'
import { QuestionBankPage } from './questions/QuestionBankPage'
import { ResultDetailPage } from './results/ResultDetailPage'
import { ResultsPage } from './results/ResultsPage'
import { StudentExamsPage } from './takeExam/StudentExamsPage'
import { TakeExamPage } from './takeExam/TakeExamPage'
import { UpcomingExamsWidget } from './takeExam/UpcomingExamsWidget'

/** The owner name shown on pages that come later. */
const M = 'Module 3'

/**
 * Module 3 — Assessment & Examination (owner: M3).
 * Question bank, AI question drafts, exam builder, online exam, marking and results. Past papers come later.
 */
export const assessmentModule: AppModule = {
  name: 'Assessment',
  number: 3,
  section: { student: 'Exams & results', lecturer: 'Exams & marking' },
  sectionHint: { student: 'Sit exams, see marks, past papers', lecturer: 'Question bank, exams and marking' },
  sidebarOrder: { student: 20, lecturer: 20 },
  routes: [
    { path: '/student/exams', roles: ['student'], element: <StudentExamsPage /> },
    { path: '/student/exams/:examId/take', roles: ['student'], element: <TakeExamPage /> },
    { path: '/student/results', roles: ['student'], element: <ResultsPage /> },
    { path: '/student/results/:resultId', roles: ['student'], element: <ResultDetailPage /> },
    {
      path: '/student/past-papers',
      roles: ['student'],
      element: (
        <ComingSoon
          title="Past papers"
          owner={M}
          icon={FileClock}
          features={[
            'Browse past papers by subject and year',
            'Practise a past paper in exam mode',
            'See model answers when available',
          ]}
        >
          Practise with earlier papers. (Planned for after the review.)
        </ComingSoon>
      ),
    },
    { path: '/lecturer/questions', roles: ['lecturer'], element: <QuestionBankPage /> },
    { path: '/lecturer/questions/ai', roles: ['lecturer'], element: <AiQuestionsPage /> },
    { path: '/lecturer/exams', roles: ['lecturer'], element: <ExamsPage /> },
    { path: '/lecturer/exams/:examId', roles: ['lecturer'], element: <ExamBuilderPage /> },
    { path: '/lecturer/marking', roles: ['lecturer'], element: <MarkingPage /> },
    { path: '/lecturer/marking/:attemptId', roles: ['lecturer'], element: <MarkAttemptPage /> },
  ],
  nav: [
    { label: 'My exams', to: '/student/exams', roles: ['student'], icon: ClipboardList },
    { label: 'Results', to: '/student/results', roles: ['student'], icon: Award },
    { label: 'Past papers', to: '/student/past-papers', roles: ['student'], icon: FileClock },
    { label: 'Question bank', to: '/lecturer/questions', roles: ['lecturer'], icon: FileQuestionMark },
    { label: 'AI questions', to: '/lecturer/questions/ai', roles: ['lecturer'], icon: Sparkles, ai: true },
    { label: 'Exams', to: '/lecturer/exams', roles: ['lecturer'], icon: CalendarClock },
    { label: 'Marking & results', to: '/lecturer/marking', roles: ['lecturer'], icon: PenLine },
  ],
  widgets: [
    { id: 'upcoming-exams', roles: ['student'], component: UpcomingExamsWidget, order: 20 },
    { id: 'marking-queue', roles: ['lecturer'], component: MarkingQueueWidget, order: 20 },
  ],
}
