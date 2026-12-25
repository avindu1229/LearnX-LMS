import { CalendarCheck, ChartColumn, Gauge, Grid3x3, Sparkles, TrendingUp, UserSearch } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ChallengePage } from './challenges/ChallengePage'
import { HeatmapPage } from './lecturer/HeatmapPage'
import { LecturerInsightsPage } from './lecturer/LecturerInsightsPage'
import { StudentInsightsPage } from './lecturer/StudentInsightsPage'
import { QuestionBankPage } from './questionBank/QuestionBankPage'
import { RecordingsPage } from './questionBank/RecordingsPage'
import { StudentProgressPage } from './student/StudentProgressPage'
import { AssistantPage } from './studyPlan/AssistantPage'
import { ReadinessPage } from './studyPlan/ReadinessPage'
import { StudyPlanPage } from './studyPlan/StudyPlanPage'
import { ClassInsightsWidget } from './lecturer/ClassInsightsWidget'
import { StudyNowWidget } from './student/StudyNowWidget'

/**
 * Module 4 — Adaptive Academic Intelligence (owner: M4).
 * Performance, topics, recommendations, study plans, exam readiness, AI assistant and class insights.
 * All numbers come from released exam results (M3 views) and practice (M2); M4 never changes marks.
 */
export const analyticsModule: AppModule = {
  name: 'Analytics',
  number: 4,
  section: { student: 'My progress', lecturer: 'Class insights' },
  sectionHint: { student: 'Scores, study plan and exam readiness', lecturer: 'How your students are doing' },
  sidebarOrder: { student: 30, lecturer: 30 },
  routes: [
    { path: '/student/progress', roles: ['student'], element: <StudentProgressPage /> },
    { path: '/student/study-plan', roles: ['student'], element: <StudyPlanPage /> },
    { path: '/student/recordings/:topicId', roles: ['student'], element: <RecordingsPage /> },
    { path: '/student/question-bank/:topicId', roles: ['student'], element: <QuestionBankPage /> },
    { path: '/student/challenges/:id', roles: ['student'], element: <ChallengePage /> },
    { path: '/student/readiness', roles: ['student'], element: <ReadinessPage /> },
    { path: '/student/assistant', roles: ['student'], element: <AssistantPage /> },
    { path: '/lecturer/insights', roles: ['lecturer'], element: <LecturerInsightsPage /> },
    { path: '/lecturer/heatmap', roles: ['lecturer'], element: <HeatmapPage /> },
    { path: '/lecturer/student-insights', roles: ['lecturer'], element: <StudentInsightsPage /> },
  ],
  nav: [
    { label: 'My performance', to: '/student/progress', roles: ['student'], icon: TrendingUp },
    { label: 'Study plan', to: '/student/study-plan', roles: ['student'], icon: CalendarCheck },
    { label: 'Exam readiness', to: '/student/readiness', roles: ['student'], icon: Gauge },
    { label: 'AI assistant', to: '/student/assistant', roles: ['student'], icon: Sparkles, ai: true },
    { label: 'Class analytics', to: '/lecturer/insights', roles: ['lecturer'], icon: ChartColumn },
    { label: 'Topic heatmap', to: '/lecturer/heatmap', roles: ['lecturer'], icon: Grid3x3 },
    { label: 'Student insights', to: '/lecturer/student-insights', roles: ['lecturer'], icon: UserSearch },
  ],
  widgets: [
    { id: 'study-now', roles: ['student'], component: StudyNowWidget, order: 5 },
    { id: 'class-insights', roles: ['lecturer'], component: ClassInsightsWidget, order: 30 },
  ],
}
