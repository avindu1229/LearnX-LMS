import { CalendarCheck, ChartColumn, Gauge, Grid3x3, Sparkles, Target, TrendingUp, UserSearch } from 'lucide-react'
import type { AppModule } from '../../app/types'
import { ComingSoon } from '../../components/ui'
import { placeholderWidget } from '../../components/PlaceholderWidget'

const M = 'Module 4'

/**
 * Module 4 — Adaptive Academic Intelligence (owner: M4).
 * Pages come from the Module 4 guide (section 21, Figma design concepts). Replace each ComingSoon with the real page.
 */
export const analyticsModule: AppModule = {
  name: 'Analytics',
  number: 4,
  section: { student: 'My progress', lecturer: 'Class insights' },
  sectionHint: { student: 'Scores, study plan and exam readiness', lecturer: 'How your students are doing' },
  sidebarOrder: { student: 30, lecturer: 30 },
  routes: [
    {
      path: '/student/progress', roles: ['student'],
      element: <ComingSoon title="My performance" owner={M} icon={TrendingUp} features={[
        'Overall performance and trend chart', 'Performance history timeline', 'Topic cards with % and status',
        'Weak and strong topics, ranked', 'Topic details: correct / incorrect by difficulty',
      ]}>How you are doing, topic by topic.</ComingSoon>,
    },
    {
      path: '/student/study-plan', roles: ['student'],
      element: <ComingSoon title="Study plan" owner={M} icon={CalendarCheck} features={[
        '“What should I study now?” – one next action', 'Recommended materials in your language (from Module 2)',
        '7-day or custom study plan', 'Tasks with duration and done / not done',
      ]}>A plan built around your weak topics and next exam.</ComingSoon>,
    },
    {
      path: '/student/readiness', roles: ['student'],
      element: <ComingSoon title="Exam readiness" owner={M} icon={Gauge} features={[
        'Readiness indicator for an upcoming exam', 'Which topics raise or lower your readiness', 'Clear: an indicator, not a grade',
      ]}>Are you ready for your next exam?</ComingSoon>,
    },
    {
      path: '/student/assistant', roles: ['student'],
      element: <ComingSoon title="AI academic assistant" owner={M} icon={Sparkles} ai features={[
        'Explains your results in plain language', 'Turns your study plan into friendly steps', 'English and Sinhala',
      ]}>Ask the AI about your own progress.</ComingSoon>,
    },
    {
      path: '/lecturer/insights', roles: ['lecturer'],
      element: <ComingSoon title="Class analytics" owner={M} icon={ChartColumn} features={[
        'Class average and trend', 'Strongest and weakest topics', 'Class performance by course', 'Progress over time',
      ]}>How your class is doing.</ComingSoon>,
    },
    {
      path: '/lecturer/heatmap', roles: ['lecturer'],
      element: <ComingSoon title="Topic heatmap" owner={M} icon={Grid3x3} features={[
        'Topic-by-topic class performance grid', 'Question difficulty and correctness patterns', 'Spot topics to re-teach',
      ]}>See where the class struggles.</ComingSoon>,
    },
    {
      path: '/lecturer/student-insights', roles: ['lecturer'],
      element: <ComingSoon title="Student insights" owner={M} icon={UserSearch} features={[
        'Learning profile of one student in your course', 'Weak topics and recent results', 'Only for students you teach',
      ]}>Help a student who is falling behind.</ComingSoon>,
    },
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
    { id: 'study-now', roles: ['student'], component: placeholderWidget('What to study next', M, 'Personal study suggestions based on your results.', { preview: 'area', icon: Target }), order: 5 },
    { id: 'class-insights', roles: ['lecturer'], component: placeholderWidget('Class insights', M, 'Weak topics across your courses.', { preview: 'bar', icon: ChartColumn }), order: 30 },
  ],
}
