import type { Dispatch, SetStateAction } from 'react'
import { SelectField, TextArea, TextField } from '../../../components/FormFields'
import { type Lang, LANGS } from '../api/sharedTypes'

/** The ways to add a material. */
export type MaterialKind = 'FILE' | 'NOTE' | 'LINK' | 'VIDEO'

/** What MaterialContentFields needs. */
type MaterialContentFieldsProps = {
  kind: MaterialKind
  setFile: Dispatch<SetStateAction<File | null>>
  text: string
  setText: Dispatch<SetStateAction<string>>
  url: string
  setUrl: Dispatch<SetStateAction<string>>
}

/** The file, note or link: the form shows only the one you chose. */
export function MaterialContentFields({
  kind,
  setFile,
  text,
  setText,
  url,
  setUrl,
}: MaterialContentFieldsProps) {
  return (
    <>
      {kind === 'FILE' ? (
        <TextField
          label="File"
          name="file"
          type="file"
          required
          accept=".pdf,.docx,.pptx,.txt,.md,.jpg,.jpeg,.png"
          hint="PDF, Word, PowerPoint, text or image. Text is read so the AI can answer questions from it."
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      ) : null}
      {kind === 'NOTE' ? (
        <TextArea
          label="Note"
          name="text"
          required
          rows={8}
          maxLength={50000}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      ) : null}
      {kind === 'LINK' || kind === 'VIDEO' ? (
        <TextField
          label={kind === 'VIDEO' ? 'Link of the recording' : 'Link'}
          name="url"
          type="url"
          required
          placeholder="https://"
          hint={kind === 'VIDEO' ? 'For example an unlisted YouTube video or a Zoom recording.' : undefined}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      ) : null}
    </>
  )
}

/** What LanguageAndPublish needs. */
type LanguageAndPublishProps = {
  language: Lang
  setLanguage: Dispatch<SetStateAction<Lang>>
  publish: boolean
  setPublish: Dispatch<SetStateAction<boolean>>
}

/** The language, and if students can see it at once. */
export function LanguageAndPublish({ language, setLanguage, publish, setPublish }: LanguageAndPublishProps) {
  return (
    <div className="form-row">
      <SelectField label="Language" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>
        {LANGS.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </SelectField>
      <label className="row" style={{ alignSelf: 'end', paddingBottom: '0.6rem' }}>
        <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> Publish now
        and notify students
      </label>
    </div>
  )
}
