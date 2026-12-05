import { Card, EmptyState } from './ui'

/** A dashboard card that marks where a module's real widget will go. */
export function placeholderWidget(title: string, owner: string, text: string) {
  const Widget = () => (
    <Card title={title}>
      <EmptyState title="Coming soon">{text} <br /><small>({owner})</small></EmptyState>
    </Card>
  )
  Widget.displayName = `Placeholder(${title})`
  return Widget
}
