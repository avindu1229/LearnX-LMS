import { useState } from 'react'
import { Loader } from '../../../components/Loader'
import { Tabs } from '../../../components/Tabs'
import type { CourseDetail } from '../api/coursesApi'
import { CourseLessons } from '../classes/CourseLessons'
import { usePlace } from '../classes/usePlace'
import { MaterialViewer } from '../materials/MaterialViewer'
import { CourseBanner } from '../shared/CourseBanner'
import { findNextStep, isReady, type Stop } from './nextStep'
import { NextStepButton } from './NextStepButton'
import { PathProgress } from './PathProgress'
import { PathTab } from './PathTab'
import { useLearningPath } from './useLearningPath'

/** Module 2: the course page of a student. The lessons of each month, and the learning path as a road of topics. */
export function StudentCourse({ course }: { course: CourseDetail }) {
  const path = useLearningPath(course)
  const { materialId, openMaterial } = usePlace()
  // Goes up when a lesson is marked as done, so the lists show it.
  const [version, setVersion] = useState(0)
  return (
    <>
      <Loader state={path}>
        {(stops) => (
          <CourseTabs course={course} stops={stops} version={version} onOpenMaterial={openMaterial} />
        )}
      </Loader>
      <MaterialViewer
        id={materialId}
        student
        onClose={() => openMaterial(null)}
        onCompleted={() => {
          path.reload()
          setVersion(version + 1)
        }}
      />
    </>
  )
}

/** What CourseTabs needs. */
type CourseTabsProps = {
  course: CourseDetail
  stops: Stop[]
  version: number
  onOpenMaterial: (id: number) => void
}

/** The banner with the next step, and the two views of the course. */
function CourseTabs(props: CourseTabsProps) {
  const { course, stops, version, onOpenMaterial } = props
  const [tab, setTab] = useState<'lessons' | 'path'>('lessons')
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
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'lessons', label: 'Lessons' },
          { value: 'path', label: 'My learning path' },
        ]}
      />
      {tab === 'lessons' ? (
        <CourseLessons course={course} version={version} />
      ) : (
        <PathTab allStops={stops} onOpenMaterial={onOpenMaterial} />
      )}
    </>
  )
}
