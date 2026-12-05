import { analyticsModule } from '../modules/analytics'
import { assessmentModule } from '../modules/assessment'
import { coursesModule } from '../modules/courses'
import { dashboardModule } from '../modules/dashboard'
import { engagementModule } from '../modules/engagement'
import { identityModule } from '../modules/identity'
import type { AppModule } from './types'

/**
 * Every module of the app. Sidebar links appear in this order.
 * You should not need to edit this file: change your own module's index.tsx instead.
 */
export const modules: AppModule[] = [
  dashboardModule,   // system-level
  coursesModule,     // M2
  assessmentModule,  // M3
  analyticsModule,   // M4
  engagementModule,  // M5
  identityModule,    // M1
]
