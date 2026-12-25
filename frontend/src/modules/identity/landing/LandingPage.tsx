import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
import { Logo } from '../../../components/Logo'
import { FeaturesSection } from './FeaturesSection'
import { FinalSection } from './FinalSection'
import { HeroSection } from './HeroSection'
import { HighlightsStrip } from './HighlightsStrip'
import { LandingMenu } from './LandingMenu'
import { reveal } from './reveal'
import { RoleTabs } from './RoleTabs'
import { StepsSection } from './StepsSection'

/** The public home page of LearnX. */
export function LandingPage() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 10))

  return (
    <div className="lp">
      <LandingMenu scrolled={scrolled} />

      {/* Hero */}
      <HeroSection />

      {/* Highlights strip */}
      <HighlightsStrip />

      {/* Features */}
      <FeaturesSection />

      {/* Roles */}
      <section id="roles" className="lp-block" style={{ paddingTop: 0 }}>
        <div className="lp-section">
          <motion.div className="lp-head" {...reveal}>
            <span className="lp-kicker">Made for everyone</span>
            <h2>The right tools for every role</h2>
          </motion.div>
          <RoleTabs />
        </div>
      </section>

      {/* How it works */}
      <StepsSection />

      {/* Final call to action */}
      <FinalSection />

      <footer className="lp-section lp-footer">
        <span className="brand">
          <Logo />
        </span>
        <span>© {new Date().getFullYear()} LearnX · A university software project</span>
      </footer>
    </div>
  )
}
