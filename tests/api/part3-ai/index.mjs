import { aiChat } from './ai-chat.mjs'
import { aiSummaryAndPractice } from './ai-summary-and-practice.mjs'
import { studentFlashcards } from './student-flashcards.mjs'
import { sharedFlashcards } from './shared-flashcards.mjs'
import { aiMonths } from './ai-months.mjs'

/** Part 3: AI chat, summaries, practice and flashcards. The steps must run in this order. */
export async function part3() {
  await aiChat()
  await aiSummaryAndPractice()
  await studentFlashcards()
  await sharedFlashcards()
  await aiMonths()
}
