import { useState } from 'react'
import { NoTopics } from '../coursePage/NoTopics'
import { type ClassChoice, ClassPicker, inClass } from '../shared/ClassPicker'
import { findNextStep, type Stop } from './nextStep'
import { PathRoad } from './PathRoad'
import { StopPanel } from './StopPanel'

/** The learning path: the topics are stops on a road, and the open topic is next to it. */
export function PathTab({
  allStops,
  onOpenMaterial,
}: {
  allStops: Stop[]
  onOpenMaterial: (id: number) => void
}) {
  const [chosen, setChosen] = useState<ClassChoice>('all')
  // Until the student clicks a stop, the next one is open.
  const [clicked, setClicked] = useState<number | null>(null)
  const topics = allStops.map((stop) => stop.topic)
  const stops = allStops.filter((stop) => inClass(stop.topic, chosen))
  const step = findNextStep(stops)
  const nextIndex = step.kind === 'finished' ? -1 : stops.indexOf(step.stop)
  const openIndex = clicked ?? Math.max(nextIndex, 0)
  // Every class of these topics once.
  const names = new Map(
    topics.flatMap((t) => (t.packageId ? [[t.packageId, t.packageName ?? ''] as const] : [])),
  )
  const classes = [...names].map(([id, name]) => ({ id, name }))
  if (allStops.length === 0) return <NoTopics />
  return (
    <>
      {classes.length > 0 ? (
        <ClassPicker
          classes={classes}
          topics={topics}
          value={chosen}
          onChange={(value) => {
            setChosen(value)
            setClicked(null)
          }}
        />
      ) : null}
      <div className="path-page">
        <PathRoad stops={stops} nextIndex={nextIndex} openIndex={openIndex} onOpen={setClicked} />
        <StopPanel stop={stops[openIndex]} number={openIndex + 1} onOpenMaterial={onOpenMaterial} />
      </div>
    </>
  )
}
