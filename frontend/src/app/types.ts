import type { ComponentType, ReactNode } from 'react'

export type Role = 'student' | 'lecturer' | 'admin'
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'

export interface CurrentUser {
  id: number
  fullName: string
  email: string
  role: Role
  status: AccountStatus
  mustChangePassword: boolean
}

/** A signed-in page. It is shown inside the app layout and only to the listed roles. */
export interface ModuleRoute {
  path: string
  element: ReactNode
  roles: Role[]
}

/** A sidebar link. */
export interface NavItem {
  label: string
  to: string
  roles: Role[]
  icon?: string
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
  routes: ModuleRoute[]
  nav: NavItem[]
  widgets: DashboardWidget[]
}
