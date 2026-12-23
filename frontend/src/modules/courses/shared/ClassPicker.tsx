import { Choices } from './Choices'

/** The chosen class: its number, 'all' for everything, or 0 for topics without a class. */
export type ClassChoice = number | 'all'

/** The parts of a topic that ClassPicker looks at. */
type InClass = { packageId?: number | null }

/** True when the topic belongs to the chosen class. */
export const inClass = (topic: InClass, choice: ClassChoice) =>
  choice === 'all' || (topic.packageId ?? 0) === choice

/** What ClassPicker needs. */
type ClassPickerProps = {
  classes: { id: number; name: string }[]
  topics: InClass[]
  value: ClassChoice
  onChange: (value: ClassChoice) => void
}

/** Buttons to look into one class: theory, revision or paper. The small number is how many topics it has. */
export function ClassPicker({ classes, topics, value, onChange }: ClassPickerProps) {
  const count = (choice: ClassChoice) => String(topics.filter((topic) => inClass(topic, choice)).length)
  const options: { value: ClassChoice; label: string; hint: string }[] = [
    { value: 'all', label: 'All', hint: count('all') },
    ...classes.map((item) => ({ value: item.id, label: item.name, hint: count(item.id) })),
  ]
  if (topics.some((topic) => !topic.packageId))
    options.push({ value: 0, label: 'For every student', hint: count(0) })
  return <Choices label="Class" value={value} options={options} onChange={onChange} />
}
