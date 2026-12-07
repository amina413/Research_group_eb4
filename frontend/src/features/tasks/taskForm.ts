/**
 * Task builder form (B5, B6): values, validation and conversion to TaskInput.
 * Question options follow shape A in docs/04-data-contract.md §3.
 */
import { z } from 'zod'
import type { Json, QuestionType, TaskFrequency, TaskType } from '@contract/database.types'
import type { QuestionInput, TaskInput, TaskWithQuestions } from '@/services/types'
import { choicesOf, numberOf, scaleOf } from '@/features/enrolments/questionOptions'

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'single_choice', label: 'Single choice (dropdown)' },
  { value: 'multi_choice', label: 'Multiple choice (checkboxes)' },
  { value: 'scale', label: 'Scale (e.g. 1–5)' },
  { value: 'number', label: 'Number' },
  { value: 'yes_no', label: 'Yes / No' },
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
]

/** Onboarding is fixed: one per study, created with the study. */
export const TASK_TYPES: { value: Exclude<TaskType, 'onboarding'>; label: string }[] = [
  { value: 'daily_task', label: 'Daily task' },
  { value: 'survey', label: 'Survey' },
  { value: 'questionnaire', label: 'Questionnaire' },
]

export const FREQUENCIES: { value: TaskFrequency; label: string }[] = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
  { value: 'once', label: 'Once' },
]

const isChoice = (t: QuestionType) => t === 'single_choice' || t === 'multi_choice'
const numberText = (v: string) => v.trim() === '' || Number.isFinite(Number(v))

const questionSchema = z
  .object({
    id: z.string().optional(),
    prompt: z.string().trim().min(1, 'Enter the question').max(500, 'Keep the question under 500 characters'),
    question_type: z.enum(['short_text', 'long_text', 'single_choice', 'multi_choice', 'scale', 'number', 'yes_no']),
    is_required: z.boolean(),
    choices: z.string(),
    scale_min: z.string(),
    scale_max: z.string(),
    min_label: z.string(),
    max_label: z.string(),
    number_min: z.string(),
    number_max: z.string(),
    unit: z.string(),
  })
  .superRefine((q, ctx) => {
    if (isChoice(q.question_type)) {
      const lines = q.choices.split('\n').map((l) => l.trim()).filter(Boolean)
      if (lines.length < 2) ctx.addIssue({ code: 'custom', path: ['choices'], message: 'Add at least two answers, one per line' })
      if (new Set(lines.map((l) => l.toLowerCase())).size !== lines.length) ctx.addIssue({ code: 'custom', path: ['choices'], message: 'Each answer must be different' })
    }
    if (q.question_type === 'scale') {
      const min = Number(q.scale_min)
      const max = Number(q.scale_max)
      if (!Number.isInteger(min) || !Number.isInteger(max) || max <= min || max - min > 10) {
        ctx.addIssue({ code: 'custom', path: ['scale_max'], message: 'Use whole numbers, with the top value above the bottom (at most 10 apart)' })
      }
    }
    if (q.question_type === 'number') {
      if (!numberText(q.number_min) || !numberText(q.number_max)) ctx.addIssue({ code: 'custom', path: ['number_max'], message: 'Minimum and maximum must be numbers' })
      else if (q.number_min.trim() !== '' && q.number_max.trim() !== '' && Number(q.number_max) <= Number(q.number_min)) {
        ctx.addIssue({ code: 'custom', path: ['number_max'], message: 'The maximum must be above the minimum' })
      }
    }
  })

export const taskSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a task title').max(200, 'Keep the title under 200 characters'),
    description: z.string().max(2000, 'Keep the description under 2000 characters'),
    task_type: z.enum(['onboarding', 'questionnaire', 'survey', 'daily_task']),
    frequency: z.enum(['once', 'daily', 'weekly']),
    counts_towards_progress: z.boolean(),
    is_active: z.boolean(),
    opens_on: z.string(),
    closes_on: z.string(),
    questions: z.array(questionSchema).min(1, 'Add at least one question'),
  })
  .refine((t) => !t.opens_on || !t.closes_on || t.closes_on >= t.opens_on, { path: ['closes_on'], message: 'The closing date must be on or after the opening date' })

export type TaskFormValues = z.infer<typeof taskSchema>
export type QuestionFormValues = TaskFormValues['questions'][number]

export function blankQuestion(): QuestionFormValues {
  return { prompt: '', question_type: 'short_text', is_required: true, choices: '', scale_min: '1', scale_max: '5', min_label: '', max_label: '', number_min: '', number_max: '', unit: '' }
}

export function toFormValues(entry: TaskWithQuestions | null): TaskFormValues {
  if (!entry) {
    return { title: '', description: '', task_type: 'daily_task', frequency: 'daily', counts_towards_progress: true, is_active: true, opens_on: '', closes_on: '', questions: [blankQuestion()] }
  }
  const { task, questions } = entry
  return {
    title: task.title,
    description: task.description ?? '',
    task_type: task.task_type,
    frequency: task.frequency,
    counts_towards_progress: task.counts_towards_progress,
    is_active: task.is_active,
    opens_on: task.opens_at?.slice(0, 10) ?? '',
    closes_on: task.closes_at?.slice(0, 10) ?? '',
    questions: questions.map((q) => {
      const scale = scaleOf(q)
      const num = numberOf(q)
      return {
        id: q.id,
        prompt: q.prompt,
        question_type: q.question_type,
        is_required: q.is_required,
        choices: choicesOf(q).map((c) => c.label).join('\n'),
        scale_min: String(scale.min),
        scale_max: String(scale.max),
        min_label: scale.min_label ?? '',
        max_label: scale.max_label ?? '',
        number_min: num.min === undefined ? '' : String(num.min),
        number_max: num.max === undefined ? '' : String(num.max),
        unit: num.unit ?? '',
      }
    }),
  }
}

/** "Prefer not to say" → "prefer_not_to_say". */
function slug(label: string): string {
  return label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'answer'
}

/**
 * Shape A options. Answers already in the database are stored by choice value,
 * so a label that already existed keeps its old value.
 */
function toOptions(q: QuestionFormValues, previous: { value: string; label: string }[]): Json | null {
  switch (q.question_type) {
    case 'single_choice':
    case 'multi_choice': {
      const used = new Set<string>()
      const choices = q.choices.split('\n').map((l) => l.trim()).filter(Boolean).map((label) => {
        let value = previous.find((p) => p.label === label)?.value ?? slug(label)
        for (let n = 2; used.has(value); n++) value = `${slug(label)}_${n}`
        used.add(value)
        return { value, label }
      })
      return { choices }
    }
    case 'scale': {
      const o: { [k: string]: Json } = { min: Number(q.scale_min), max: Number(q.scale_max) }
      if (q.min_label.trim()) o.min_label = q.min_label.trim()
      if (q.max_label.trim()) o.max_label = q.max_label.trim()
      return o
    }
    case 'number': {
      const o: { [k: string]: Json } = {}
      if (q.number_min.trim()) o.min = Number(q.number_min)
      if (q.number_max.trim()) o.max = Number(q.number_max)
      if (q.unit.trim()) o.unit = q.unit.trim()
      return Object.keys(o).length ? o : null
    }
    default:
      return null
  }
}

export function toTaskInput(values: TaskFormValues, existing: TaskWithQuestions | null): TaskInput {
  const onboarding = values.task_type === 'onboarding'
  const questions: QuestionInput[] = values.questions.map((q) => {
    const before = existing?.questions.find((x) => x.id === q.id)
    return {
      ...(q.id ? { id: q.id } : {}),
      prompt: q.prompt.trim(),
      question_type: q.question_type,
      is_required: q.is_required,
      options: toOptions(q, before ? choicesOf(before) : []),
    }
  })
  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    task_type: values.task_type,
    frequency: onboarding ? 'once' : values.frequency,
    counts_towards_progress: onboarding ? false : values.counts_towards_progress,
    is_active: values.is_active,
    opens_at: values.opens_on ? `${values.opens_on}T00:00:00Z` : null,
    closes_at: values.closes_on ? `${values.closes_on}T23:59:59Z` : null,
    questions,
  }
}
