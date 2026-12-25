import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ease } from '../../../components/motion/ease'

/** The answers that the small chat types. */
const answers = [
  'A derivative tells you how fast something changes. Think of it as the slope at one point.',
  'ව්‍යුත්පන්නය යනු යම් දෙයක් වෙනස් වන වේගයයි.',
]

/** A mini AI chat that "types" its answer. */
export function AiBubble() {
  const [which, setWhich] = useState(0)
  const [shown, setShown] = useState(0)
  const text = answers[which]

  useEffect(() => {
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n < text.length) return n + 1
        return n
      })
    }, 35)
    const next = window.setTimeout(
      () => {
        setWhich((w) => (w + 1) % answers.length)
        setShown(0)
      },
      text.length * 35 + 3500,
    )
    return () => {
      window.clearInterval(id)
      window.clearTimeout(next)
    }
  }, [text])

  return (
    <motion.div
      className="ai-bubble"
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease, delay: 0.9 }}
    >
      <div className="ai-head">
        <Sparkles size={14} /> LearnX AI tutor
      </div>
      <div className="ai-q">{which === 0 ? 'What is a derivative?' : 'සිංහලෙන් කියන්න'}</div>
      <div className="ai-a">
        {text.slice(0, shown)}
        <span className="caret" />
      </div>
    </motion.div>
  )
}
