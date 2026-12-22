import { Construction, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Stagger, StaggerItem } from './motion/Stagger'
import { PageHeader } from './PageHeader'

/**
 * Placeholder for a page a module member has not built yet.
 * `features` lists what the page must do (taken from that module's guide), so the owner knows exactly what to build.
 *   <ComingSoon title="Question bank" owner="Module 3" icon={FileQuestionMark} features={['Create questions', …]}>Short description.</ComingSoon>
 */
export function ComingSoon({
  title,
  owner,
  children,
  features,
  icon: Icon = Construction,
  ai,
}: {
  title: string
  owner: string
  children?: ReactNode
  features?: string[]
  icon?: LucideIcon
  ai?: boolean
}) {
  return (
    <>
      <PageHeader title={title} subtitle={children} />
      <Stagger className="planned">
        <PlannedIntro ai={ai} Icon={Icon} owner={owner} />
        {features?.length ? <PlannedFeatures features={features} /> : null}
      </Stagger>
    </>
  )
}

/** The top box: who builds this page. */
function PlannedIntro({ ai, Icon, owner }: { ai: boolean | undefined; Icon: LucideIcon; owner: string }) {
  return (
    <StaggerItem>
      <section className={`card planned-hero ${ai ? 'card-ai' : ''}`}>
        <span className={`planned-icon ${ai ? 'ai' : ''}`}>
          <Icon size={26} />
        </span>
        <div>
          <span className="badge badge-amber">Coming soon</span>
          <h2 style={{ marginTop: '0.4rem' }}>
            This page is being built by <strong>{owner}</strong>
          </h2>
          <p className="muted">
            The design, menu link and page are ready. The module owner adds the real content here.
          </p>
        </div>
      </section>
    </StaggerItem>
  )
}

/** The numbered list of planned features. */
function PlannedFeatures({ features }: { features: string[] }) {
  return (
    <StaggerItem>
      <section className="card">
        <header className="card-header">
          <h2>What this page will have</h2>
          <span className="muted">{features.length} features</span>
        </header>
        <ul className="planned-list">
          {features.map((f, i) => (
            <li key={f}>
              <span className="planned-num">{i + 1}</span>
              {f}
            </li>
          ))}
        </ul>
      </section>
    </StaggerItem>
  )
}
