/**
 * CSV exports for researchers (C8). Rows use enrolment ids, never names or
 * emails (R-X8).
 */
import Papa from 'papaparse'
import type { Applicant, StudyResponses } from '@/services/types'
import { formatAnswer } from './formatAnswer'

export function applicantsCsv(applicants: Applicant[]): string {
  const prompts = applicants[0]?.answers.map((a) => a.question) ?? []
  const rows = applicants.map((a) => {
    const row: Record<string, string> = {
      enrolment_id: a.enrolment.id,
      status: a.enrolment.status,
      source: a.source_label ?? '',
      applied_at: a.enrolment.applied_at,
      consented_at: a.enrolment.consented_at ?? '',
      reviewed_at: a.enrolment.reviewed_at ?? '',
      rejection_reason: a.enrolment.rejection_reason ?? '',
    }
    for (const q of prompts) {
      const answer = a.answers.find((x) => x.question.id === q.id)?.answer
      row[q.prompt] = formatAnswer(q, answer)
    }
    return row
  })
  return Papa.unparse(rows, { columns: ['enrolment_id', 'status', 'source', 'applied_at', 'consented_at', 'reviewed_at', 'rejection_reason', ...prompts.map((q) => q.prompt)] })
}

/** One row per answered question: enrolment, task, period, question, answer. */
export function responsesCsv({ tasks, responses }: StudyResponses): string {
  const rows = responses.flatMap((r) => {
    const entry = tasks.find((t) => t.task.id === r.task_id)
    if (!entry) return []
    const answers = typeof r.answers === 'object' && r.answers !== null && !Array.isArray(r.answers) ? r.answers : {}
    return entry.questions.map((q) => ({
      enrolment_id: r.enrolment_id,
      task: entry.task.title,
      task_type: entry.task.task_type,
      due_date: r.due_date,
      submitted_at: r.submitted_at,
      question: q.prompt,
      answer: formatAnswer(q, answers[q.id]),
    }))
  })
  return Papa.unparse(rows, { columns: ['enrolment_id', 'task', 'task_type', 'due_date', 'submitted_at', 'question', 'answer'] })
}

/** Starts a browser download of `csv`. */
export function downloadCsv(fileName: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}
