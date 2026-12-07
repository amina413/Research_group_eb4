/**
 * Recruitment quotas (C6, R-R9): targets per answer to an onboarding
 * single_choice question, e.g. 15 people aged 18–24. Progress comes from
 * get_study_stats. Quotas guide approval; they never block it.
 */
import { useState } from 'react'
import type { QuotaProgress, TaskQuestionRow } from '@contract/database.types'
import { FieldError } from '@/components/shared/FieldError'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { choicesOf } from '@/features/enrolments/questionOptions'
import { useCreateStudyQuota, useDeleteStudyQuota } from '@/features/studies/useStudies'
import { QuotaError } from '@/lib/errors'

/** Progress bars grouped by question. `onRemove` adds a remove button per quota. */
export function QuotaList({ quotas, onRemove }: { quotas: QuotaProgress[]; onRemove?: (quota: QuotaProgress) => void }) {
  if (quotas.length === 0) return <p className="text-muted-foreground">No quotas set.</p>
  const prompts = [...new Set(quotas.map((q) => q.prompt))]
  return (
    <div className="flex flex-col gap-6">
      {prompts.map((prompt) => (
        <div key={prompt} className="flex flex-col gap-3">
          <h3 className="font-semibold">{prompt}</h3>
          <ul className="flex flex-col gap-3">
            {quotas
              .filter((q) => q.prompt === prompt)
              .map((q) => {
                const met = q.approved_count >= q.target_count
                return (
                  <li key={q.quota_id} className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,10rem)_1fr_auto_auto]">
                    <span className="truncate">{q.choice_label}</span>
                    <span aria-hidden className="h-3 rounded-full bg-secondary">
                      <span
                        className="block h-full rounded-full bg-chart-1"
                        style={{ width: `${Math.min(100, (q.approved_count / q.target_count) * 100)}%` }}
                      />
                    </span>
                    <span className="font-semibold">
                      {q.approved_count} / {q.target_count}
                      <span className="sr-only"> approved</span>
                      {met && <span className="ml-2 text-helper font-medium text-muted-foreground">Quota met</span>}
                    </span>
                    {onRemove && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="col-span-3 justify-self-start sm:col-span-1"
                        aria-label={`Remove quota ${q.prompt}: ${q.choice_label}`}
                        onClick={() => onRemove(q)}
                      >
                        Remove
                      </Button>
                    )}
                  </li>
                )
              })}
          </ul>
        </div>
      ))}
    </div>
  )
}

function AddQuota({ studyId, questions, quotas }: { studyId: string; questions: TaskQuestionRow[]; quotas: QuotaProgress[] }) {
  const create = useCreateStudyQuota(studyId)
  const [questionId, setQuestionId] = useState(questions[0]?.id ?? '')
  const [choice, setChoice] = useState('')
  const [target, setTarget] = useState('')
  const [targetError, setTargetError] = useState<string | null>(null)

  const question = questions.find((q) => q.id === questionId)
  const used = new Set(quotas.filter((q) => q.question_id === questionId).map((q) => q.choice_value))
  const choices = question ? choicesOf(question).filter((c) => !used.has(c.value)) : []

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(target)
    if (!/^\d+$/.test(target.trim()) || n < 1) {
      setTargetError('Enter a whole number, 1 or more')
      return
    }
    setTargetError(null)
    if (!choice) return
    create.mutate(
      { question_id: questionId, choice_value: choice, target_count: n },
      {
        onSuccess: () => {
          setChoice('')
          setTarget('')
        },
      },
    )
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <h3 className="font-semibold">Add a quota</h3>
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_8rem_auto] sm:items-end">
        <div className="flex flex-col gap-2">
          <Label htmlFor="quota-question">Question</Label>
          <Select
            value={questionId}
            onValueChange={(v) => {
              setQuestionId(v)
              setChoice('')
            }}
          >
            <SelectTrigger id="quota-question" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {questions.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  {q.prompt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quota-answer">Answer</Label>
          <Select value={choice} onValueChange={setChoice} disabled={choices.length === 0}>
            <SelectTrigger id="quota-answer" className="w-full">
              <SelectValue placeholder={choices.length === 0 ? 'All answers have a quota' : 'Select'} />
            </SelectTrigger>
            <SelectContent>
              {choices.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quota-target">Target</Label>
          <Input
            id="quota-target"
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            aria-invalid={targetError ? true : undefined}
            aria-describedby={targetError ? 'quota-target-error' : undefined}
          />
        </div>
        <Button type="submit" variant="secondary" disabled={!choice || create.isPending}>
          {create.isPending ? 'Adding…' : 'Add quota'}
        </Button>
      </div>
      {targetError && <FieldError id="quota-target-error">{targetError}</FieldError>}
      {create.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {create.error instanceof QuotaError && create.error.code === 'duplicate'
              ? 'That answer already has a quota.'
              : "We couldn't add the quota. Please try again."}
          </AlertDescription>
        </Alert>
      )}
    </form>
  )
}

/** Quotas card body on the study overview: list with remove, plus the add form. */
export function QuotaEditor({ studyId, quotas, questions }: { studyId: string; quotas: QuotaProgress[]; questions: TaskQuestionRow[] }) {
  const remove = useDeleteStudyQuota()
  const choiceQuestions = questions.filter((q) => q.question_type === 'single_choice')

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">
        Aim for a balanced group by onboarding answer. Counts are approved participants. Quotas don't stop anyone applying or being approved.
      </p>
      <QuotaList quotas={quotas} onRemove={(q) => remove.mutate(q.quota_id)} />
      {remove.isError && (
        <Alert variant="destructive">
          <AlertDescription>We couldn't remove the quota. Please try again.</AlertDescription>
        </Alert>
      )}
      {choiceQuestions.length > 0 ? (
        <AddQuota studyId={studyId} questions={choiceQuestions} quotas={quotas} />
      ) : (
        <p className="text-muted-foreground">Add a single-choice question (e.g. age band) to the onboarding questionnaire to set quotas.</p>
      )}
    </div>
  )
}
