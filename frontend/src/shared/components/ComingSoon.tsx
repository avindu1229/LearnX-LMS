import { Badge, GlassCard } from './ui.tsx'
import { Link } from './Link.tsx'

/** The one page every unfinished module uses. Add a `description` to the module's nav entry to change the text. */
export function ComingSoon({ title, description, backTo }: { title: string; description?: string; backTo: string }) {
  return (
    <GlassCard className="coming-soon">
      <Badge tone="info">Coming Soon</Badge>
      <h1>{title}</h1>
      <p className="muted">{description ?? 'This part of LearnX is still being built.'}</p>
      <p className="muted">It is on the roadmap and will appear here once it is ready.</p>
      <Link to={backTo} className="btn">Back to dashboard</Link>
    </GlassCard>
  )
}
