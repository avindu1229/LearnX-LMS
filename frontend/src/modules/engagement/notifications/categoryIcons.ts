import {
  Award,
  BookOpen,
  CreditCard,
  FileText,
  GraduationCap,
  Info,
  Lightbulb,
  Lock,
  type LucideIcon,
  Megaphone,
  Trophy,
} from 'lucide-react'
import type { NotificationCategory } from '../api/notificationsApi'

/** The small picture of each kind of notification. */
export const categoryIcons: Record<NotificationCategory, LucideIcon> = {
  EXAM: GraduationCap,
  RESULT: Trophy,
  COURSE: BookOpen,
  MATERIAL: FileText,
  RECOMMENDATION: Lightbulb,
  ACHIEVEMENT: Award,
  ANNOUNCEMENT: Megaphone,
  SYSTEM: Info,
  SECURITY: Lock,
  PAYMENT: CreditCard,
}
