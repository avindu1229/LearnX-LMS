import { type FormEvent, useState } from 'react'
import { notify } from '../../../lib/notify'
import { errorMessage } from '../../../lib/useApi'
import type { Topic } from '../api/coursesApi'
import { materialsApi } from '../api/materialsApi'
import type { Lang } from '../api/sharedTypes'
import type { MaterialKind } from './MaterialContentFields'

/** Keeps what the person types, and sends the new material to the server. */
export function useAddMaterial(topic: Topic, courseId: number, onSaved: () => void) {
  const [kind, setKind] = useState<MaterialKind>('FILE')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState<Lang>('EN')
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [publish, setPublish] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const form = new FormData()
    form.set('topicId', String(topic.id))
    form.set('title', title)
    form.set('description', description)
    form.set('language', language)
    form.set('publish', String(publish))
    if (kind === 'FILE' && file) form.set('file', file)
    if (kind === 'NOTE') form.set('text', text)
    if (kind === 'LINK' || kind === 'VIDEO') form.set('url', url)
    form.set('isRecording', String(kind === 'VIDEO'))
    try {
      const m = await materialsApi.createMaterial(courseId, form)
      notify.success(m.textStatus === 'INDEXED' ? 'Uploaded. The AI can now use this material.' : 'Added.')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return {
    kind,
    setKind,
    title,
    setTitle,
    description,
    setDescription,
    language,
    setLanguage,
    setFile,
    text,
    setText,
    url,
    setUrl,
    publish,
    setPublish,
    busy,
    error,
    submit,
  }
}
