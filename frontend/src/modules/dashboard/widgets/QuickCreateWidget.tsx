import { FilePlus2, type LucideIcon, Megaphone, Sparkles, Upload, Wand2 } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import { ease } from '../../../components/motion/ease'

/** The buttons of the "Quick create" card. */
const creates: { label: string; hint: string; to: string; icon: LucideIcon; tone: string }[] = [
  {
    label: 'Upload material',
    hint: 'PDF, slides, video',
    to: '/lecturer/materials',
    icon: Upload,
    tone: 'blue',
  },
  { label: 'Create exam', hint: 'MCQ or structured', to: '/lecturer/exams', icon: FilePlus2, tone: 'cyan' },
  {
    label: 'AI questions',
    hint: 'Draft from your notes',
    to: '/lecturer/questions/ai',
    icon: Wand2,
    tone: 'violet',
  },
  { label: 'Announcement', hint: 'Tell your class', to: '/announcements', icon: Megaphone, tone: 'amber' },
]

/** Dashboard card: buttons to make something new. */
export function QuickCreateWidget() {
  return (
    <Card title="Create something" icon={Sparkles}>
      <div className="qc-grid">
        {creates.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.07, ease }}
          >
            <Link to={c.to} className={`qc-tile qc-${c.tone}`}>
              <span className="qc-icon">
                <c.icon size={18} />
              </span>
              <strong>{c.label}</strong>
              <small>{c.hint}</small>
            </Link>
          </motion.div>
        ))}
      </div>
    </Card>
  )
}
