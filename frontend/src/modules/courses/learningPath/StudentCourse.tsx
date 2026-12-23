import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import type { CourseDetail } from '../api/coursesApi'
import { NoTopics } from '../coursePage/NoTopics'
import { LiveClassesCard } from '../liveClasses/LiveClassesCard'
import { MaterialViewer } from '../materials/MaterialViewer'
import { type ClassChoice, ClassPicker, inClass } from '../shared/ClassPicker'
import { CourseBanner } from '../shared/CourseBanner'
import { findNextStep, isReady, type Stop } from './nextStep'
import { NextStepButton } from './NextStepButton'
import { PathProgress } from './PathProgress'
import { PathRoad } from './PathRoad'
import { StopPanel } from './StopPanel'
import { useLearningPath } from './useLearningPath'

/** Module 2: the course page of a student. The topics are stops on a road. */
export function StudentCourse({ course }: { course: CourseDetail }) {
  const path = useLearningPath(course)
  const [params, setParams] = useSearchParams()
  const openMaterial = (id: number) => setParams({ material: String(id) })
  return (
    <>
      <Loader state={path}>
        {(stops) => <PathView course={course} stops={stops} onOpenMaterial={openMaterial} />}
      </Loader>
      <MaterialViewer
        id={Number(params.get('material')) || null}
        student
        onClose={() => setParams({})}
        onCompleted={path.reload}
      />
    </>
  )
}

/** The banner, the classes, the road, and the open topic next to it. */
function PathView(props: { course: CourseDetail; stops: Stop[]; onOpenMaterial: (id: number) => void }) {
  const { course, stops: allStops, onOpenMaterial } = props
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
  return (
    <>
      <CourseBanner
        course={course}
        actions={stops.some(isReady) ? <NextStepButton step={step} onOpenMaterial={onOpenMaterial} /> : null}
        side={stops.length ? <PathProgress stops={stops} /> : null}
      />
      <LiveClassesCard courseId={course.id} />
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
      {stops.length === 0 ? (
        <NoTopics manage={false} />
      ) : (
        <div className="path-page">
          <PathRoad stops={stops} nextIndex={nextIndex} openIndex={openIndex} onOpen={setClicked} />
          <StopPanel stop={stops[openIndex]} number={openIndex + 1} onOpenMaterial={onOpenMaterial} />
        </div>
      )}
    </>
  )
}
