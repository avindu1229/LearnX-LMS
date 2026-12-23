import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Loader } from '../../../components/Loader'
import { Tabs } from '../../../components/Tabs'
import type { CourseDetail } from '../api/coursesApi'
import { ClassGrid } from '../classes/ClassGrid'
import { LiveClassesCard } from '../liveClasses/LiveClassesCard'
import { MaterialViewer } from '../materials/MaterialViewer'
import { CourseBanner } from '../shared/CourseBanner'
import { findNextStep, isReady, type Stop } from './nextStep'
import { NextStepButton } from './NextStepButton'
import { PathProgress } from './PathProgress'
import { PathTab } from './PathTab'
import { useLearningPath } from './useLearningPath'

/** Module 2: the course page of a student. The classes are cards, and the learning path is a road of topics. */
export function StudentCourse({ course }: { course: CourseDetail }) {
  const path = useLearningPath(course)
  const [params, setParams] = useSearchParams()
  const openMaterial = (id: number) => setParams({ material: String(id) })
  return (
    <>
      <Loader state={path}>
        {(stops) => <CourseTabs course={course} stops={stops} onOpenMaterial={openMaterial} />}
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

/** The banner with the next step, and the two views of the course. */
function CourseTabs(props: { course: CourseDetail; stops: Stop[]; onOpenMaterial: (id: number) => void }) {
  const { course, stops, onOpenMaterial } = props
  const [tab, setTab] = useState<'classes' | 'path'>('classes')
  return (
    <>
      <CourseBanner
        course={course}
        actions={
          stops.some(isReady) ? (
            <NextStepButton step={findNextStep(stops)} onOpenMaterial={onOpenMaterial} />
          ) : null
        }
        side={stops.length ? <PathProgress stops={stops} /> : null}
      />
      <LiveClassesCard courseId={course.id} />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'classes', label: 'Classes' },
          { value: 'path', label: 'My learning path' },
        ]}
      />
      {tab === 'classes' ? (
        <ClassGrid course={course} student />
      ) : (
        <PathTab allStops={stops} onOpenMaterial={onOpenMaterial} />
      )}
    </>
  )
}
