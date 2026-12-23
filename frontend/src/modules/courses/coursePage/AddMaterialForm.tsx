import { Upload } from 'lucide-react'
import { Button } from '../../../components/Button'
import { TextArea, TextField } from '../../../components/FormFields'
import { Alert } from '../../../components/Messages'
import { Tabs } from '../../../components/Tabs'
import type { Topic } from '../api/coursesApi'
import { LanguageAndPublish, MaterialContentFields } from './MaterialContentFields'
import { useAddMaterial } from './useAddMaterial'

/** Add a file, a note, a link or a recording to a topic. */
export function AddMaterialForm({
  courseId,
  topic,
  onSaved,
}: {
  courseId: number
  topic: Topic
  onSaved: () => void
}) {
  const {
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
  } = useAddMaterial(topic, courseId, onSaved)
  return (
    <form className="form" onSubmit={submit}>
      {error ? <Alert>{error}</Alert> : null}
      <Tabs
        value={kind}
        onChange={setKind}
        tabs={[
          { value: 'FILE', label: 'Upload a file' },
          { value: 'NOTE', label: 'Write a note' },
          { value: 'LINK', label: 'Add a link' },
          { value: 'VIDEO', label: 'Add a recording' },
        ]}
      />
      <TextField
        label="Title"
        name="title"
        required
        minLength={2}
        maxLength={150}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <MaterialContentFields
        kind={kind}
        setFile={setFile}
        text={text}
        setText={setText}
        url={url}
        setUrl={setUrl}
      />
      <TextArea
        label="Description"
        name="description"
        rows={2}
        maxLength={1000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <LanguageAndPublish
        language={language}
        setLanguage={setLanguage}
        publish={publish}
        setPublish={setPublish}
      />
      <div className="form-actions">
        <Button type="submit" loading={busy}>
          <Upload size={15} /> Add material
        </Button>
      </div>
    </form>
  )
}
