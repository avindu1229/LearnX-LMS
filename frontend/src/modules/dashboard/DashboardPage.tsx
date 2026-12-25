import { useEffect, useRef, useState } from 'react'
import { useCurrentUser } from '../../app/AuthContext'
import { modules } from '../../app/modules'
import type { DashboardWidget } from '../../app/types'
import { Stagger, StaggerItem } from '../../components/motion/Stagger'
import { TemporaryPasswordReminder } from '../identity/profile/TemporaryPasswordReminder'
import { DashboardHero } from './hero/DashboardHero'

/** How many card columns fit: 3 on a wide screen, 2 on a laptop/tablet, 1 on a phone. */
function useColumnCount(ref: React.RefObject<HTMLElement | null>) {
  const [cols, setCols] = useState(3)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width
      setCols(w >= 980 ? 3 : w >= 620 ? 2 : 1)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return cols
}

/** Splits the widget list into runs: a wide card stands alone, normal cards are grouped between wide ones. */
function runs(widgets: DashboardWidget[]) {
  const out: ({ wide: DashboardWidget } | { cards: DashboardWidget[] })[] = []
  for (const w of widgets) {
    const last = out[out.length - 1]
    if (w.wide) out.push({ wide: w })
    else if (last && 'cards' in last) last.cards.push(w)
    else out.push({ cards: [w] })
  }
  return out
}

/** Moves the soft light on whichever card the mouse is over (see `.spot` in app.css). */
function spotlight(e: React.PointerEvent) {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.card, .stat')
  if (!el) return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}

/**
 * One dashboard for every role: a welcome banner, then cards from each module's `widgets` list.
 * Members add their dashboard card in their own module file — not here.
 *
 * Layout: cards are dealt left-to-right into columns (like a Pinterest board), so a short card
 * never gets stretched to match a tall neighbour and there are no big empty boxes.
 */
export function DashboardPage() {
  const user = useCurrentUser()
  const ref = useRef<HTMLDivElement>(null)
  const cols = useColumnCount(ref)
  const widgets = modules
    .flatMap((m) => m.widgets)
    .filter((w) => w.roles.includes(user.role))
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50))

  return (
    <>
      <TemporaryPasswordReminder />
      <DashboardHero />
      <div ref={ref} className="spot" onPointerMove={spotlight}>
        <Stagger className="widgets">
          {runs(widgets).map((run, r) => {
            if ('wide' in run) {
              const Widget = run.wide.component
              return (
                <StaggerItem key={run.wide.id}>
                  <Widget />
                </StaggerItem>
              )
            }
            const columns = Array.from({ length: Math.min(cols, run.cards.length) }, (_, c) =>
              run.cards.filter((_, i) => i % cols === c),
            )
            return (
              <div key={r} className="widget-cols" style={{ '--cols': cols } as React.CSSProperties}>
                {columns.map((col, c) => (
                  <div key={c} className="widget-col">
                    {col.map(({ id, component: Widget }) => (
                      <StaggerItem key={id}>
                        <Widget />
                      </StaggerItem>
                    ))}
                  </div>
                ))}
              </div>
            )
          })}
        </Stagger>
      </div>
    </>
  )
}
