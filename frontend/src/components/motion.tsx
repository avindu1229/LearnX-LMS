/**
 * Small animation helpers built on Motion (https://motion.dev).
 * Use these instead of writing animations by hand, so the whole app moves the same way.
 *
 *   <Stagger>            – children fade + slide in one after another
 *     <StaggerItem>…</StaggerItem>
 *   </Stagger>
 *   <CountUp value={42} /> – a number that counts up from 0
 *
 * Users who turn on "reduce motion" in their OS get no movement (see MotionConfig in main.tsx).
 */
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, type ReactNode } from 'react'

export const ease = [0.22, 1, 0.36, 1] as const

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
}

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

/** Fades + slides its content in once. */
export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease, delay }}
    >
      {children}
    </motion.div>
  )
}

/** Counts from 0 up to `value` when it first appears. */
export function CountUp({
  value,
  decimals = 0,
  suffix = '',
}: {
  value: number
  decimals?: number
  suffix?: string
}) {
  const reduce = useReducedMotion()
  const mv = useMotionValue(0)
  const text = useTransform(
    mv,
    (v) =>
      v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) +
      suffix,
  )

  useEffect(() => {
    if (reduce) {
      mv.set(value)
      return
    }
    const controls = animate(mv, value, { duration: 1.1, ease })
    return () => controls.stop()
  }, [value, reduce, mv])

  return <motion.span>{text}</motion.span>
}
