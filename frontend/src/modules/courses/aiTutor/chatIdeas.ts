import { BookOpenText, Key, Lightbulb, ListChecks, type LucideIcon, Puzzle } from 'lucide-react'

/** The two chat pages: AI tutor (TUTOR) and Ask my course (COURSE). */
export type ChatMode = 'TUTOR' | 'COURSE'

/** One ready question. The student clicks it and does not have to type. */
export type ChatIdea = { icon: LucideIcon; title: string; detail: string; question: string }

/** Ready questions about one topic. */
export function topicIdeas(mode: ChatMode, topic: string): ChatIdea[] {
  const both: ChatIdea[] = [
    {
      icon: Lightbulb,
      title: 'Explain it simply',
      detail: 'Easy words and one example',
      question: `Explain ${topic} in simple words, with one example.`,
    },
    {
      icon: BookOpenText,
      title: 'Give me the main points',
      detail: 'A short list to remember',
      question: `What are the main points of ${topic}? Give me a short list.`,
    },
  ]
  const tutorOnly: ChatIdea[] = [
    {
      icon: ListChecks,
      title: 'Quiz me',
      detail: 'Three questions, one by one',
      question: `Ask me 3 short questions about ${topic}, one by one. Wait for my answer each time.`,
    },
    {
      icon: Puzzle,
      title: 'Help me remember it',
      detail: 'A trick or a small story',
      question: `Give me an easy trick to remember ${topic}.`,
    },
  ]
  const courseOnly: ChatIdea[] = [
    {
      icon: Key,
      title: 'Show the key words',
      detail: 'Each word with its meaning',
      question: `List the key words of ${topic} with their meanings.`,
    },
    {
      icon: Puzzle,
      title: 'Show me an example',
      detail: 'From your lecturer’s notes',
      question: `Show me an example of ${topic} from the notes.`,
    },
  ]
  return [...both, ...(mode === 'TUTOR' ? tutorOnly : courseOnly)]
}

/** When no course is chosen: one example, so the student sees what kind of question to ask. */
export const generalIdeas: ChatIdea[] = [
  {
    icon: Lightbulb,
    title: 'Example: Explain Ohm’s law simply',
    detail: 'Choose a course above to get questions about your own topics',
    question: 'Explain Ohm’s law in simple words, with one example.',
  },
]

/** Short questions to continue after an answer. */
export const followUps = ['Explain it more simply', 'Give me an example', 'Ask me a question about this']
