import { BookOpenText, Calendar, Key, Lightbulb, ListChecks, type LucideIcon, Puzzle } from 'lucide-react'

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

/** Ready questions when no course is chosen. */
export const generalIdeas: ChatIdea[] = [
  {
    icon: Lightbulb,
    title: 'Explain photosynthesis simply',
    detail: 'Science',
    question: 'Explain photosynthesis simply.',
  },
  {
    icon: Puzzle,
    title: 'Tips to remember formulas',
    detail: 'Mathematics and Science',
    question: 'Give me 3 tips to remember formulas.',
  },
  {
    icon: BookOpenText,
    title: 'ඕම් නියමය සරලව පැහැදිලි කරන්න',
    detail: 'සිංහලෙන් අහන්න',
    question: 'ඕම් නියමය සරලව පැහැදිලි කරන්න.',
  },
  {
    icon: Calendar,
    title: 'Plan my study time',
    detail: 'One hour each evening',
    question: 'I can study for one hour each evening. Help me plan my week.',
  },
]

/** Short questions to continue after an answer. */
export const followUps = ['Explain it more simply', 'Give me an example', 'Ask me a question about this']
