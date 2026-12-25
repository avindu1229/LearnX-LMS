import { type FormEvent, useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import { coursesApi } from '../api/coursesApi'
import { type LessonType, materialsApi } from '../api/materialsApi'
import type { LessonsData } from '../api/monthsApi'
import type { Lang } from '../api/sharedTypes'
import type { MaterialKind } from './MaterialContentFields'

/** What is known before the lecturer starts to type. */
type NewLesson = {
  data: LessonsData
  type: LessonType
  date: string
  title?: string
  topicId?: number
  onSaved: () => void
}

/** Keeps what the lecturer types, and sends the new tute, paper or recording to the server. */
export function useAddLesson({ data, type, date, title, topicId, onSaved }: NewLesson) {
  const [form, setForm] = useState({
    kind: (type === 'RECORDING' ? 'VIDEO' : 'FILE') as MaterialKind,
    title: title ?? '',
    topicId: topicId ?? data.topics[0]?.id ?? 0,
    newTopic: '',
    text: '',
    url: '',
    language: 'EN' as Lang,
    publish: true,
  })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Changes one or more fields. */
  const change = (part: Partial<typeof form>) => setForm((old) => ({ ...old, ...part }))

  /** The number of the chosen topic. A new topic is saved first, in the same class and month. */
  const findTopic = async () => {
    if (form.topicId) return form.topicId
    const topic = await coursesApi.createTopic(data.course.id, {
      name: form.newTopic,
      packageId: data.class?.id ?? null,
      period: data.month?.period ?? null,
    })
    change({ topicId: topic.id }) // when the upload fails, the next try uses this topic
    return topic.id
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const body = new FormData()
      body.set('topicId', String(await findTopic()))
      body.set('title', form.title)
      body.set('lessonDate', date)
      body.set('language', form.language)
      body.set('publish', String(form.publish))
      body.set('isPaper', String(type === 'PAPER'))
      body.set('isRecording', String(form.kind === 'VIDEO'))
      if (form.kind === 'FILE' && file) body.set('file', file)
      if (form.kind === 'NOTE') body.set('text', form.text)
      if (form.kind === 'LINK' || form.kind === 'VIDEO') body.set('url', form.url)
      const saved = await materialsApi.createMaterial(data.course.id, body)
      notify.success(saved.textStatus === 'INDEXED' ? 'Added. The AI can use it too.' : 'Added.')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  return { form, change, setFile, busy, error, submit }
}
