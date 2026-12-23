import { Modal } from '../../../components/Modal'
import type { Topic } from '../api/coursesApi'
import type { LiveClass } from '../api/liveClassesApi'
import type { LessonType, Material } from '../api/materialsApi'
import type { LessonsData } from '../api/monthsApi'
import { LiveClassForm } from '../liveClasses/LiveClassForm'
import { AddLessonForm } from './AddLessonForm'
import { EditLessonForm } from './EditLessonForm'
import { lessonLook } from './lessonLook'
import { TopicForm } from './TopicForm'

/** Which form is open on the month page. */
export type OpenForm =
  | { show: 'add'; type: LessonType; title?: string; date?: string }
  | { show: 'edit'; material: Material }
  | { show: 'live'; live?: LiveClass }
  | { show: 'topic'; topic?: Topic }

/** What LessonWindow needs. */
type LessonWindowProps = { data: LessonsData; form: OpenForm; onClose: () => void; onSaved: () => void }

/** The name at the top of the window. */
function windowTitle(form: OpenForm) {
  if (form.show === 'add') return `Add a ${lessonLook[form.type].name.toLowerCase()}`
  if (form.show === 'edit') return 'Change the lesson'
  if (form.show === 'live') return form.live ? 'Change the live class' : 'Add a live class'
  return form.topic ? 'Change the topic' : 'Add a topic'
}

/** The one window of the month page. It shows the form that the lecturer asked for. */
export function LessonWindow({ data, form, onClose, onSaved }: LessonWindowProps) {
  const courseId = data.course.id
  const packageId = data.class?.id ?? null
  const period = data.month?.period
  return (
    <Modal open title={windowTitle(form)} onClose={onClose} wide={form.show === 'add'}>
      {form.show === 'add' ? (
        <AddLessonForm
          data={data}
          type={form.type}
          first={{ title: form.title, date: form.date }}
          onSaved={onSaved}
        />
      ) : form.show === 'edit' ? (
        <EditLessonForm m={form.material} topics={data.topics} onSaved={onSaved} />
      ) : form.show === 'live' ? (
        <LiveClassForm courseId={courseId} live={form.live} place={{ packageId, period }} onSaved={onSaved} />
      ) : (
        <TopicForm
          courseId={courseId}
          topic={form.topic}
          startPackageId={packageId ?? 0}
          startPeriod={period ?? ''}
          onSaved={onSaved}
        />
      )}
    </Modal>
  )
}
