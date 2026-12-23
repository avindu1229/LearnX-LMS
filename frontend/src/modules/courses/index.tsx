import {
  BookOpen,
  BrainCircuit,
  Layers,
  Library,
  ListChecks,
  MessageCircleQuestionMark,
  Presentation,
  Sparkles,
  Store,
} from 'lucide-react'
import type { AppModule } from '../../app/types'
import { AiTutorWidget } from './aiTutor/AiTutorWidget'
import { MyCoursesPage } from './courses/MyCoursesPage'
import { MyCoursesWidget } from './courses/MyCoursesWidget'
import { AdminCoursePage } from './admin/AdminCoursePage'
import { AdminCoursesPage } from './admin/AdminCoursesPage'
import { CourseDetailPage } from './coursePage/CourseDetailPage'
import { BuyClassesPage } from './buy/BuyClassesPage'
import { BuySubjectPage } from './buy/BuySubjectPage'
import { ClassPage } from './classes/ClassPage'
import { MyClassesPage } from './classes/MyClassesPage'
import { MonthPage } from './month/MonthPage'
import { OpenLessonsPage } from './month/OpenLessonsPage'
import { AiChatPage } from './aiTutor/AiChatPage'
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
      path: '/courses/:courseId/open-lessons',
      element: <OpenLessonsPage />,
      roles: ['student', 'lecturer', 'admin'],
    },
    { path: '/classes', roles: ['lecturer'], element: <MyClassesPage /> },
    { path: '/classes/:classId', element: <ClassPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/classes/:classId/:period', element: <MonthPage />, roles: ['student', 'lecturer', 'admin'] },
    { path: '/buy-classes', roles: ['student'], element: <BuyClassesPage /> },
    { path: '/buy-classes/:subjectId', roles: ['student'], element: <BuySubjectPage /> },
    { path: '/ai-tutor', roles: ['student'], element: <AiChatPage mode="TUTOR" /> },
    { path: '/ask-my-course', roles: ['student'], element: <AiChatPage mode="COURSE" /> },
    { path: '/practice', roles: ['student'], element: <PracticePage /> },
    { path: '/flashcards', roles: ['student'], element: <FlashcardsPage /> },
    // The old address of "My classes". The dashboard still uses it.
    { path: '/lecturer/materials', roles: ['lecturer'], element: <MyClassesPage /> },
    { path: '/lecturer/flashcards', roles: ['lecturer'], element: <FlashcardsPage /> },
    { path: '/admin/courses', roles: ['admin'], element: <AdminCoursesPage /> },
    { path: '/admin/courses/:subjectId', roles: ['admin'], element: <AdminCoursePage /> },
  ],
  nav: [
    { label: 'My courses', to: '/courses', roles: ['student', 'lecturer'], icon: BookOpen },
    { label: 'Buy classes', to: '/buy-classes', roles: ['student'], icon: Store },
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
    { label: 'My classes', to: '/classes', roles: ['lecturer'], icon: Presentation },
    { label: 'AI flashcards', to: '/lecturer/flashcards', roles: ['lecturer'], icon: BrainCircuit, ai: true },
    { label: 'Courses', to: '/admin/courses', roles: ['admin'], icon: Library },
  ],
  widgets: [
    { id: 'my-courses', roles: ['student', 'lecturer'], component: MyCoursesWidget, order: 10 },
    { id: 'ai-tutor', roles: ['student'], component: AiTutorWidget, order: 15 },
  ],
}
