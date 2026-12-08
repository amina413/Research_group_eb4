/** Turns a shape-B answer into readable text for researchers (C5, C8). */
import type { Json, TaskQuestionRow } from '@contract/database.types'
import { choicesOf, numberOf } from './questionOptions'

export function formatAnswer(question: TaskQuestionRow, answer: Json | undefined): string {
  if (answer === undefined || answer === null || answer === '') return ''
  switch (question.question_type) {
    case 'single_choice':
    case 'multi_choice': {
      const labels = new Map(choicesOf(question).map((c) => [c.value, c.label]))
      const values = Array.isArray(answer) ? answer : [answer]
      return values.map((v) => labels.get(String(v)) ?? String(v)).join(', ')
    }
    case 'yes_no':
      return answer === true ? 'Yes' : answer === false ? 'No' : String(answer)
    case 'number': {
      const { unit } = numberOf(question)
      return unit ? `${String(answer)} ${unit}` : String(answer)
    }
    default:
      return typeof answer === 'object' ? JSON.stringify(answer) : String(answer)
  }
}
