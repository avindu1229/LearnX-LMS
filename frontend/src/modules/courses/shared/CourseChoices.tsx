import type { CourseSummary } from '../api/coursesApi'
import { type Choice, Choices } from './Choices'
import { courseColor, subjectLook } from './courseLook'

/** All my courses as buttons. `anyLabel` adds a first button for "no course". */
export function CourseChoices({
  courses,
  value,
  onChange,
  anyLabel,
}: {
  courses: CourseSummary[]
  value: number
  onChange: (courseId: number) => void
  anyLabel?: string
}) {
  const options: Choice<number>[] = courses.map((course) => {
    const { icon: Icon } = subjectLook(course.subject.name)
    return {
      value: course.id,
      label: (
        <>
          <span className="chip-icon" style={{ background: courseColor(course.id) }}>
            <Icon size={13} />
          </span>
          {course.title}
        </>
      ),
    }
  })
  if (anyLabel) options.unshift({ value: 0, label: anyLabel })
  return <Choices label="Course" value={value} options={options} onChange={onChange} />
}
