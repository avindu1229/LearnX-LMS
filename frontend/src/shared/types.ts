import type { ComponentType } from 'react'

export type Role = 'student' | 'teacher' | 'admin'

export interface User {
  id: number
  fullName: string
  email: string
  role: Role
  status: string
}

/**
 * One entry in a role's sidebar. Give it a `page` and it is a working page.
 * Leave `page` out and the app shows the reusable Coming Soon page for it automatically.
 */
export interface NavItem {
  slug: string // '' is the dashboard, otherwise the URL part after /<role>/
  label: string
  description?: string // shown on the Coming Soon page
  page?: ComponentType
}

export interface RoleModule {
  role: Role
  base: string // for example '/admin'
  nav: NavItem[]
}
