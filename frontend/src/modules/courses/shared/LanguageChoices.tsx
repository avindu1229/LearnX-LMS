import { type Lang, LANGS } from '../api/sharedTypes'
import { Choices } from './Choices'

/** English, Sinhala or Singlish. */
export function LanguageChoices({ value, onChange }: { value: Lang; onChange: (language: Lang) => void }) {
  return <Choices label="Language" value={value} options={LANGS} onChange={onChange} />
}
