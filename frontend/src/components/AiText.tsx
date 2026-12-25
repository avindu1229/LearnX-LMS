import type { ReactNode } from 'react'

/** Very small Markdown renderer for AI answers: headings, bullet lists, bold. Text only, no HTML is ever injected. */
export function AiText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let list: string[] = []
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length}>
          {list.map((l, i) => (
            <li key={i}>{bold(l)}</li>
          ))}
        </ul>,
      )
      list = []
    }
  }
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    if (/^\s*[-*•]\s+/.test(line)) {
      list.push(line.replace(/^\s*[-*•]\s+/, ''))
      continue
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      list.push(line.replace(/^\s*/, ''))
      continue
    }
    flush()
    if (!line.trim()) continue
    const h = /^#{1,4}\s+(.*)$/.exec(line)
    blocks.push(h ? <h4 key={blocks.length}>{bold(h[1])}</h4> : <p key={blocks.length}>{bold(line)}</p>)
  }
  flush()
  return <div className="ai-text">{blocks}</div>
}

/** Shows **text** in bold. */
function bold(s: string): ReactNode {
  const parts = s.split(/\*\*(.+?)\*\*/g)
  return parts.map((p, i) => (i % 2 === 1 ? <strong key={i}>{p}</strong> : p))
}
