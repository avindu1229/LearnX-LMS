import { ArrowRight, Check } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { ease } from '../../../components/motion/ease'

/** "Create free account" and "I already have an account". */
export function HeroButtons() {
  return (
    <motion.div
      className="lp-cta"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease, delay: 0.28 }}
    >
      <Link className="btn btn-primary" to="/register">
        Create free account <ArrowRight size={18} />
      </Link>
      <Link className="btn btn-secondary" to="/login">
        I already have an account
      </Link>
    </motion.div>
  )
}

/** Three short promises under the buttons. */
export function HeroTrust() {
  return (
    <motion.div
      className="lp-trust"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.5 }}
    >
      <span>
        <Check size={16} /> Free for students
      </span>
      <span>
        <Check size={16} /> English & සිංහල
      </span>
      <span>
        <Check size={16} /> Secure accounts
      </span>
    </motion.div>
  )
}
