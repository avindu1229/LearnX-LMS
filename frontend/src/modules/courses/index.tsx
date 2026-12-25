import {
  BookOpen,
  BrainCircuit,
  Layers,
  Library,
  ListChecks,
  MessageCircleQuestionMark,
  Sparkles,
} from 'lucide-react'
import type { AppModule } from '../../app/types'
import { AiTutorWidget } from './aiTutor/AiTutorWidget'
import { MyCoursesPage } from './courses/MyCoursesPage'
import { MyCoursesWidget } from './courses/MyCoursesWidget'
import { AdminCoursePage } from './admin/AdminCoursePage'
import { AdminCoursesPage } from './admin/AdminCoursesPage'
import { CourseDetailPage } from './coursePage/CourseDetailPage'
import { AiChatPage } from './aiTutor/AiChatPage'
import { MonthPage } from './month/MonthPage'
import { FlashcardsPage } from './flashcards/FlashcardsPage'
import { PracticePage } from './practice/PracticePage'

/**
 * Module 2 — Course & AI Learning (owner: M2).
 * Pages come from the Module 2 guide (section 11, Figma screens).
 */
export const coursesModule: AppModule = {
  name: 'Courses',
  number: 2,
  section: { student: 'Learn', lecturer: 'Teach', admin: 'Courses' },
  sectionHint: {
    student: 'Courses, AI tutor and practice',
    lecturer: 'Your courses, materials and AI flashcards',
    admin: 'Every course on LearnX',
  },
  sidebarOrder: { student: 10, lecturer: 10, admin: 20 },
  routes: [
    { path: '/courses', element: <MyCoursesPage />, roles: ['student', 'lecturer'] },
    { path: '/courses/:courseId', element: <CourseDetailPage />, roles: ['student', 'lecturer', 'admin'] },
    {
      path: '/courses/:courseId/classes/:classId/months/:period',
      element: <MonthPage />,
      roles: ['student', 'lecturer', 'admin'],
    },
    { path: '/ai-tutor', roles: ['student'], element: <AiChatPage mode="TUTOR" /> },
    { path: '/ask-my-course', roles: ['student'], element: <AiChatPage mode="COURSE" /> },
    { path: '/practice', roles: ['student'], element: <PracticePage /> },
    { path: '/flashcards', roles: ['student'], element: <FlashcardsPage /> },
    // "Upload material" on the dashboard uses this address. The lecturer first chooses a course.
    { path: '/lecturer/materials', roles: ['lecturer'], element: <MyCoursesPage /> },
    { path: '/lecturer/flashcards', roles: ['lecturer'], element: <FlashcardsPage /> },
    { path: '/admin/courses', roles: ['admin'], element: <AdminCoursesPage /> },
    { path: '/admin/courses/:subjectId', roles: ['admin'], element: <AdminCoursePage /> },
  ],
  nav: [
    { label: 'My courses', to: '/courses', roles: ['student', 'lecturer'], icon: BookOpen },
    { label: 'AI tutor', to: '/ai-tutor', roles: ['student'], icon: Sparkles, ai: true },
    {
      label: 'Ask my course',
      to: '/ask-my-course',
      roles: ['student'],
      icon: MessageCircleQuestionMark,
      ai: true,
    },
    { label: 'Practice', to: '/practice', roles: ['student'], icon: ListChecks, ai: true },
    { label: 'Flashcards', to: '/flashcards', roles: ['student'], icon: Layers },
    { label: 'AI flashcards', to: '/lecturer/flashcards', roles: ['lecturer'], icon: BrainCircuit, ai: true },
    { label: 'Courses', to: '/admin/courses', roles: ['admin'], icon: Library },
  ],
  widgets: [
    { id: 'my-courses', roles: ['student', 'lecturer'], component: MyCoursesWidget, order: 10 },
    { id: 'ai-tutor', roles: ['student'], component: AiTutorWidget, order: 15 },
  ],
}
