import { Trophy } from 'lucide-react'
import { isDone, type Stop } from './nextStep'
import { PathStop } from './PathStop'
import { roadTo, STOP_HEIGHT, stopPlace } from './roadShape'

/** The road with one stop for each topic, and a trophy at the end. */
export function PathRoad({
  stops,
  nextIndex,
  openIndex,
  onOpen,
}: {
  stops: Stop[]
  nextIndex: number
  openIndex: number
  onOpen: (index: number) => void
}) {
  const height = (stops.length + 1) * STOP_HEIGHT - 20
  const finish = stopPlace(stops.length)
  // The coloured part of the road goes to the stop where the student is now.
  const reached = nextIndex === -1 ? stops.length : nextIndex
  return (
    <div className="road" style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="road-colour" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--brand-cyan)" />
          </linearGradient>
        </defs>
        <path className="road-base" d={roadTo(stops.length)} />
        {reached > 0 ? <path className="road-done" d={roadTo(reached)} /> : null}
        <path className="road-line" d={roadTo(stops.length)} />
      </svg>
      {stops.map((stop, i) => (
        <PathStop
          key={stop.topic.id}
          stop={stop}
          index={i}
          isNext={i === nextIndex}
          isOpen={i === openIndex}
          onOpen={() => onOpen(i)}
        />
      ))}
      <div className="stop-place" style={{ left: `${finish.x}%`, top: finish.y }}>
        <div className={`stop finish ${stops.every(isDone) ? 'done' : ''}`}>
          <span className="stop-circle">
            <Trophy size={26} />
          </span>
          <span className="stop-label">
            <strong>Course finished</strong>
          </span>
        </div>
      </div>
    </div>
  )
}
