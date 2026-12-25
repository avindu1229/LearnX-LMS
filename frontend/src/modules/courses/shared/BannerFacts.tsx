import type { LucideIcon } from 'lucide-react'

/** One number with its name, for example 3 topics. Write the name for one thing: "Topic". */
export type BannerFact = { icon: LucideIcon; name: string; value: number }

/** Two or three big numbers on the right side of a banner. */
export function BannerFacts({ facts }: { facts: BannerFact[] }) {
  return (
    <dl className="subject-facts">
      {facts.map(({ icon: Icon, name, value }) => (
        <div key={name}>
          <dd>{value}</dd>
          <dt>
            <Icon size={14} /> {value === 1 ? name : `${name}s`}
          </dt>
        </div>
      ))}
    </dl>
  )
}
