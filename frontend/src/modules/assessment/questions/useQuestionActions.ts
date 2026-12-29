import { notify } from '../../../lib/notify'
import { type ApiState, errorMessage } from '../../../lib/useApi'
import type { Paged } from '../../courses/api/sharedTypes'
import { type Question, questionsApi } from '../api/questionsApi'

/** Runs an action on a question, then loads the list again. */
export function useQuestionActions(list: ApiState<Paged<Question> | null>, onChanged?: () => void) {
  const act = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn()
      notify.success(done)
      list.reload()
      onChanged?.()
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }
  const reject = (q: Question) => {
    const reason = window.prompt('Why is this question rejected?')
    if (reason) void act(() => questionsApi.setQuestionStatus(q.id, 'REJECTED', reason), 'Question rejected')
  }
  return { act, reject }
}
