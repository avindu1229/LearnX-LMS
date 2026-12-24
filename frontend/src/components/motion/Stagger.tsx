import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { ease } from './ease'

/** The children start one after another. */
const container = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }

/** Each child fades in and moves up a little. */
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
}

/** Shows its children one after another. */
export function Stagger({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <motion.div className={className} style={style} variants={container} initial="hidden" animate="show">
      {children}
    </motion.div>
  )
}

/** One child of Stagger. */
export function StaggerItem({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <motion.div className={className} style={style} variants={item}>
      {children}
    </motion.div>
  )
}
