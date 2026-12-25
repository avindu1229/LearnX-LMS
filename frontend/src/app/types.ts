import type { ComponentType, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** The three kinds of users. */
export type Role = 'student' | 'lecturer' | 'admin'
/** The states an account can be in. */
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'

/** The person who is signed in. */
export interface CurrentUser {
  id: number
  fullName: string
  email: string
  role: Role
  status: AccountStatus
  /** A new admin must pick an own password before anything else. */
  mustChangePassword: boolean
  /** Still uses the password that an admin gave. */
  hasTemporaryPassword: boolean
  /** May also create and suspend other admins. */
  isSuperAdmin: boolean
}

/** A signed-in page. It is shown inside the app layout and only to the listed roles. */
export interface ModuleRoute {
  path: string
  element: ReactNode
  roles: Role[]
  /** Only a super admin may open this page. */
  superAdminOnly?: boolean
}

/** A sidebar link. `icon` is a lucide-react icon (https://lucide.dev/icons). */
export interface NavItem {
  label: string
  to: string
  roles: Role[]
  icon?: LucideIcon
  /** Only a super admin sees this link. */
  superAdminOnly?: boolean
  /** Marks an AI feature: the link is shown in violet with an "AI" tag. */
  ai?: boolean
  /** Filled in by the layout with the module's section name. Do not set it yourself. */
  group?: string
}

/** A card on a dashboard. Lower `order` comes first; `wide` spans two columns. */
export interface DashboardWidget {
  id: string
  roles: Role[]
  component: ComponentType
  order?: number
  wide?: boolean
}

/** What each module gives the app. Edit ONLY your own module's file. */
export interface AppModule {
  name: string
  /** Module number from the project plan (1–5). Shown as "M2" etc. in the sidebar. Leave out for system pages. */
  number?: number
  /** Sidebar section title. Can differ per role, e.g. { student: 'My progress', lecturer: 'Class analytics' }. */
  section?: string | Partial<Record<Role, string>>
  /** One short line under the section title that tells a newcomer what is inside, e.g. 'Courses, AI tutor and practice'. Can differ per role. */
  sectionHint?: string | Partial<Record<Role, string>>
  /** Where this module's section sits in the sidebar for each role (lower = higher up). Default 50. */
  sidebarOrder?: Partial<Record<Role, number>>
  routes: ModuleRoute[]
  nav: NavItem[]
  widgets: DashboardWidget[]
}
