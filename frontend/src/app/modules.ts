import { adminModule } from '../features/admin/index.ts'
import { studentModule } from '../features/student/index.ts'
import { teacherModule } from '../features/teacher/index.ts'
import type { Role, RoleModule } from '../shared/types.ts'

export const modules: Record<Role, RoleModule> = {
  admin: adminModule,
  teacher: teacherModule,
  student: studentModule,
}

export const roleHome = (role: Role) => modules[role].base
