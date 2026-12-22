import { modules } from './modules'
import type { CurrentUser, NavItem } from './types'

/** One foldable group of links in the sidebar. */
export interface Section {
  key: string
  title: string
  hint?: string
  number?: number
  items: NavItem[]
}

/** Builds the sidebar sections for one user: one section per module, in each module's sidebarOrder. */
export function sectionsFor({ role, isSuperAdmin }: CurrentUser): Section[] {
  return modules
    .map((m, i) => {
      const title = typeof m.section === 'string' ? m.section : (m.section?.[role] ?? m.name)
      const hint = typeof m.sectionHint === 'string' ? m.sectionHint : m.sectionHint?.[role]
      const items = m.nav
        .filter((n) => n.roles.includes(role) && (!n.superAdminOnly || isSuperAdmin))
        .map((n) => ({ ...n, group: m.number ? `M${m.number} · ${title}` : title }))
      return { key: m.name, title, hint, number: m.number, items, order: m.sidebarOrder?.[role] ?? 50 + i }
    })
    .filter((s) => s.items.length > 0)
    .sort((a, b) => a.order - b.order)
}
