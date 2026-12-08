import { BookOpen, BrainCircuit, FileText, Layers, Library, ListChecks, MessageCircleQuestionMark, Sparkles } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { AiTutorWidget, MyCoursesPage, MyCoursesWidget } from './MyCoursesPage'

const M = 'Module 2'

/**
 * Module 2 — Course & AI Learning (owner: M2).
 * Pages come from the Module 2 guide (section 11, Figma screens). Replace each ComingSoon with the real page.
 */
export const coursesModule: AppModule = {
  name: 'Courses',
  number: 2,
  section: { student: 'Learn', lecturer: 'Teach', admin: 'Courses' },
  sectionHint: { student: 'Courses, AI tutor and practice', lecturer: 'Your courses, materials and AI flashcards', admin: 'Every course on LearnX' },
  sidebarOrder: { student: 10, lecturer: 10, admin: 20 },
  routes: [
    { path: '/courses', element: <MyCoursesPage />, roles: ['student', 'lecturer'] },
    {
      path: '/ai-tutor', roles: ['student'],
      element: <ComingSoon title="AI tutor" owner={M} icon={Sparkles} ai features={[
        'Chat with an AI learning assistant', 'Answers in English, සිංහල or Singlish', 'Explain a topic simply, step by step',
        'Keeps the chat history for this course', 'Safe: never shows other students’ data',
      ]}>Your personal AI learning assistant.</ComingSoon>,
    },
    {
      path: '/ask-my-course', roles: ['student'],
      element: <ComingSoon title="Ask my course" owner={M} icon={MessageCircleQuestionMark} ai features={[
        'Ask a question about one course', 'Answer uses only that course’s materials', 'Shows which material the answer came from',
        'Says clearly when the answer is not in the materials',
      ]}>Questions answered from your own course materials.</ComingSoon>,
    },
    {
      path: '/practice', roles: ['student'],
      element: <ComingSoon title="Practice questions" owner={M} icon={ListChecks} ai features={[
        'Choose topic, question type, difficulty, count and language', 'AI generates practice questions',
        'Answer them and see instant feedback', 'AI summaries of a topic or material (short / detailed)',
      ]}>Generate practice questions and summaries for any topic.</ComingSoon>,
    },
    {
      path: '/flashcards', roles: ['student'],
      element: <ComingSoon title="Flashcards" owner={M} icon={Layers} ai features={[
        'Generate a flashcard set from a topic or material', 'Study mode: flip cards, previous / next',
        'Track study progress', 'Use flashcards shared by your lecturer',
      ]}>Smart revision cards.</ComingSoon>,
    },
    {
      path: '/lecturer/materials', roles: ['lecturer'],
      element: <ComingSoon title="Topics & materials" owner={M} icon={FileText} features={[
        'Create, edit and reorder topics', 'Upload materials (PDF, slides, notes) to a topic',
        'View, replace and remove materials', 'Materials are checked and indexed for the AI',
      ]}>Organise your course content.</ComingSoon>,
    },
    {
      path: '/lecturer/flashcards', roles: ['lecturer'],
      element: <ComingSoon title="Flashcards & AI review" owner={M} icon={BrainCircuit} ai features={[
        'Create shared flashcard sets', 'Generate flashcards with AI', 'Review, edit, approve or reject AI content',
        'Publish approved sets to students',
      ]}>Create and review learning content.</ComingSoon>,
    },
    {
      path: '/admin/courses', roles: ['admin'],
      element: <ComingSoon title="Subjects & courses" owner={M} icon={Library} features={[
        'Create and edit subjects', 'Create course offerings under a subject', 'Assign lecturers to courses',
        'Publish, archive or hide courses',
      ]}>The academic structure: Subject → Course → Topic → Material.</ComingSoon>,
    },
  ],
  nav: [
    { label: 'My courses', to: '/courses', roles: ['student', 'lecturer'], icon: BookOpen },
    { label: 'AI tutor', to: '/ai-tutor', roles: ['student'], icon: Sparkles, ai: true },
    { label: 'Ask my course', to: '/ask-my-course', roles: ['student'], icon: MessageCircleQuestionMark, ai: true },
    { label: 'Practice', to: '/practice', roles: ['student'], icon: ListChecks, ai: true },
    { label: 'Flashcards', to: '/flashcards', roles: ['student'], icon: Layers },
    { label: 'Topics & materials', to: '/lecturer/materials', roles: ['lecturer'], icon: FileText },
    { label: 'AI flashcards', to: '/lecturer/flashcards', roles: ['lecturer'], icon: BrainCircuit, ai: true },
    { label: 'Subjects & courses', to: '/admin/courses', roles: ['admin'], icon: Library },
  ],
  widgets: [
    { id: 'my-courses', roles: ['student', 'lecturer'], component: MyCoursesWidget, order: 10 },
    { id: 'ai-tutor', roles: ['student'], component: AiTutorWidget, order: 15 },
  ],
}
