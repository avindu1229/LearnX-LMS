import { Award, CalendarClock, ClipboardList, FileClock, FileQuestionMark, PenLine, Sparkles } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { placeholderWidget } from '../../components/PlaceholderWidget'

const M = 'Module 3'

/**
 * Module 3 — Assessment & Examination (owner: M3).
 * Pages come from the Module 3 guide (section 21, Figma screens). Replace each ComingSoon with the real page.
 */
export const assessmentModule: AppModule = {
  name: 'Assessment',
  number: 3,
  section: { student: 'Exams & results', lecturer: 'Exams & marking' },
  sectionHint: { student: 'Sit exams, see marks, past papers', lecturer: 'Question bank, exams and marking' },
  sidebarOrder: { student: 20, lecturer: 20 },
  routes: [
    {
      path: '/student/exams', roles: ['student'],
      element: <ComingSoon title="My exams" owner={M} icon={ClipboardList} features={[
        'Upcoming exams with date, time and duration', 'Exam details and instructions', 'Online exam: timer, question navigator, auto-save',
        'Submit confirmation', 'Upload handwritten answers when the exam asks for it',
      ]}>Your upcoming and open exams.</ComingSoon>,
    },
    {
      path: '/student/results', roles: ['student'],
      element: <ComingSoon title="Results & feedback" owner={M} icon={Award} features={[
        'Released results only', 'Score and grade per exam', 'Detailed feedback per question', 'Lecturer comments on written answers',
      ]}>See how you did once results are released.</ComingSoon>,
    },
    {
      path: '/student/past-papers', roles: ['student'],
      element: <ComingSoon title="Past papers" owner={M} icon={FileClock} features={[
        'Browse past papers by subject and year', 'Practise a past paper in exam mode', 'See model answers when available',
      ]}>Practise with earlier papers.</ComingSoon>,
    },
    {
      path: '/lecturer/questions', roles: ['lecturer'],
      element: <ComingSoon title="Question bank" owner={M} icon={FileQuestionMark} features={[
        'Create and edit questions (MCQ, short, structured, essay)', 'Tag each question with topic and difficulty',
        'Search and filter the bank', 'Reuse questions across exams',
      ]}>All your questions in one place.</ComingSoon>,
    },
    {
      path: '/lecturer/questions/ai', roles: ['lecturer'],
      element: <ComingSoon title="AI question generator" owner={M} icon={Sparkles} ai features={[
        'Generate draft questions from a topic', 'Review, edit, approve or reject each draft',
        'Only approved questions go into the bank',
      ]}>AI drafts questions, you stay in control.</ComingSoon>,
    },
    {
      path: '/lecturer/exams', roles: ['lecturer'],
      element: <ComingSoon title="Exams" owner={M} icon={CalendarClock} features={[
        'Create an exam and select questions', 'Schedule start / end time and duration', 'Choose who can sit the exam',
        'See student submissions',
      ]}>Build and schedule exams.</ComingSoon>,
    },
    {
      path: '/lecturer/marking', roles: ['lecturer'],
      element: <ComingSoon title="Marking & results" owner={M} icon={PenLine} features={[
        'Automatic marking for objective questions', 'Manual marking queue for written / handwritten answers',
        'Verify and release results', 'Exam integrity dashboard',
      ]}>Mark answers and release results.</ComingSoon>,
    },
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
    { id: 'upcoming-exams', roles: ['student'], component: placeholderWidget('Upcoming exams', M, 'Your next exams will appear here.', { preview: 'exams', icon: CalendarClock }), order: 20 },
    { id: 'marking-queue', roles: ['lecturer'], component: placeholderWidget('Marking queue', M, 'Answers waiting for manual marking.', { preview: 'queue', icon: PenLine }), order: 20 },
  ],
}

