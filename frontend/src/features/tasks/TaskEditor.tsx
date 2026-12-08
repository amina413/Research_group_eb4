/**
 * Task builder (B5 onboarding questionnaire, B6 questionnaires, surveys and
 * daily tasks). Every question_type in the contract can be added, reordered
 * and removed. The onboarding task's type and frequency are fixed and it never
 * counts towards progress (R-M1).
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { ErrorSummary } from '@/components/shared/ErrorSummary'
import { FieldError } from '@/components/shared/FieldError'
import { TextField } from '@/components/shared/TextField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { TaskInput, TaskWithQuestions } from '@/services/types'
import { blankQuestion, FREQUENCIES, QUESTION_TYPES, TASK_TYPES, taskSchema, toFormValues, toTaskInput, type TaskFormValues } from './taskForm'

function SelectField<T extends string>({
  id,
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  id: string
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function CheckboxField({ id, label, checked, onChange, disabled, hint }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} disabled={disabled} aria-describedby={hint ? `${id}-hint` : undefined} className="mt-0.5" />
      <div className="flex flex-col gap-1">
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
        {hint && (
          <p id={`${id}-hint`} className="text-helper text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}

interface QuestionCardProps {
  index: number
  count: number
  control: Control<TaskFormValues>
  register: UseFormRegister<TaskFormValues>
  errors: FieldErrors<TaskFormValues>
  onMove: (to: number) => void
  onRemove: () => void
}

function QuestionCard({ index, count, control, register, errors, onMove, onRemove }: QuestionCardProps) {
  const type = useWatch({ control, name: `questions.${index}.question_type` })
  const e = errors.questions?.[index]
  const id = (name: string) => `q${index}-${name}`
  const n = index + 1

  return (
    <li>
      <Card>
        <CardHeader>
          <CardTitle>
            <h3>Question {n}</h3>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <TextField id={id('prompt')} label="Question" error={e?.prompt?.message} {...register(`questions.${index}.prompt`)} />
          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <Controller
              control={control}
              name={`questions.${index}.question_type`}
              render={({ field }) => <SelectField id={id('type')} label="Answer type" value={field.value} onChange={field.onChange} options={QUESTION_TYPES} />}
            />
            <Controller
              control={control}
              name={`questions.${index}.is_required`}
              render={({ field }) => <CheckboxField id={id('required')} label="Required" checked={field.value} onChange={field.onChange} />}
            />
          </div>

          {(type === 'single_choice' || type === 'multi_choice') && (
            <div className="flex flex-col gap-2">
              <Label htmlFor={id('choices')}>Answers (one per line)</Label>
              <Textarea
                id={id('choices')}
                aria-invalid={e?.choices ? true : undefined}
                aria-describedby={e?.choices ? `${id('choices')}-error` : undefined}
                {...register(`questions.${index}.choices`)}
              />
              {e?.choices && <FieldError id={`${id('choices')}-error`}>{e.choices.message}</FieldError>}
            </div>
          )}

          {type === 'scale' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id={id('smin')} label="Lowest value" inputMode="numeric" {...register(`questions.${index}.scale_min`)} />
              <TextField id={id('smax')} label="Highest value" inputMode="numeric" error={e?.scale_max?.message} {...register(`questions.${index}.scale_max`)} />
              <TextField id={id('lmin')} label="Label for lowest (optional)" placeholder="e.g. Not at all" {...register(`questions.${index}.min_label`)} />
              <TextField id={id('lmax')} label="Label for highest (optional)" placeholder="e.g. Extremely" {...register(`questions.${index}.max_label`)} />
            </div>
          )}

          {type === 'number' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField id={id('nmin')} label="Minimum (optional)" inputMode="decimal" {...register(`questions.${index}.number_min`)} />
              <TextField id={id('nmax')} label="Maximum (optional)" inputMode="decimal" error={e?.number_max?.message} {...register(`questions.${index}.number_max`)} />
              <TextField id={id('unit')} label="Unit (optional)" placeholder="e.g. hours" {...register(`questions.${index}.unit`)} />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move question ${n} up`}>
              Move up
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={`Move question ${n} down`}>
              Move down
            </Button>
            <Button type="button" variant="destructive" size="sm" disabled={count === 1} onClick={onRemove} aria-label={`Remove question ${n}`}>
              Remove
            </Button>
          </div>
        </CardContent>
      </Card>
    </li>
  )
}

interface TaskEditorProps {
  /** null = new task. */
  entry: TaskWithQuestions | null
  isPublished: boolean
  isPending: boolean
  error: boolean
  onSave: (input: TaskInput) => void
  onCancel: () => void
}

export function TaskEditor({ entry, isPublished, isPending, error, onSave, onCancel }: TaskEditorProps) {
  const onboarding = entry?.task.task_type === 'onboarding'
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitted },
  } = useForm<TaskFormValues>({ resolver: zodResolver(taskSchema), defaultValues: toFormValues(entry) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'questions' })

  const messages = [
    errors.title?.message,
    errors.closes_on?.message,
    errors.questions?.root?.message ?? errors.questions?.message,
    ...(errors.questions && Array.isArray(errors.questions)
      ? errors.questions.flatMap((q, i) =>
          q ? Object.values(q).flatMap((f) => (f && typeof f === 'object' && 'message' in f && f.message ? [`Question ${i + 1}: ${String(f.message)}`] : [])) : [],
        )
      : []),
  ].filter((m): m is string => Boolean(m))

  return (
    <form noValidate onSubmit={handleSubmit((v) => onSave(toTaskInput(v, entry)))} className="flex flex-col gap-6">
      <h2 className="text-section font-semibold">{entry ? `Edit: ${entry.task.title}` : 'New task'}</h2>
      {isPublished && (
        <Alert variant="warning">
          <AlertDescription>This study is live. Changes apply to participants from now on.</AlertDescription>
        </Alert>
      )}
      {isSubmitted && <ErrorSummary errors={messages} />}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <TextField id="task-title" label="Task title" error={errors.title?.message} {...register('title')} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-description">
              <span>
                Description <span className="font-normal text-muted-foreground">(optional, shown to participants)</span>
              </span>
            </Label>
            <Textarea id="task-description" {...register('description')} />
          </div>

          {onboarding ? (
            <p className="text-muted-foreground">Onboarding questionnaire: answered once when someone applies. It doesn't count towards progress.</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  control={control}
                  name="task_type"
                  render={({ field }) => (
                    <SelectField id="task-type" label="Type" value={field.value as (typeof TASK_TYPES)[number]['value']} onChange={field.onChange} options={TASK_TYPES} />
                  )}
                />
                <Controller
                  control={control}
                  name="frequency"
                  render={({ field }) => <SelectField id="task-frequency" label="How often" value={field.value} onChange={field.onChange} options={FREQUENCIES} />}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField id="task-opens" label="Opens on (optional)" type="date" {...register('opens_on')} />
                <TextField id="task-closes" label="Closes on (optional)" type="date" error={errors.closes_on?.message} {...register('closes_on')} />
              </div>
              <Controller
                control={control}
                name="counts_towards_progress"
                render={({ field }) => (
                  <CheckboxField
                    id="task-counts"
                    label="Counts towards completion %"
                    hint="Only these tasks count when working out progress and rewards."
                    checked={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </>
          )}
          <Controller
            control={control}
            name="is_active"
            render={({ field }) => <CheckboxField id="task-active" label="Active (participants can see it)" checked={field.value} onChange={field.onChange} />}
          />
        </CardContent>
      </Card>

      <section aria-labelledby="questions-title" className="flex flex-col gap-4">
        <h2 id="questions-title" className="text-subsection font-semibold">
          Questions
        </h2>
        <ol className="flex flex-col gap-4">
          {fields.map((f, i) => (
            <QuestionCard key={f.id} index={i} count={fields.length} control={control} register={register} errors={errors} onMove={(to) => move(i, to)} onRemove={() => remove(i)} />
          ))}
        </ol>
        <Button type="button" variant="secondary" className="self-start" onClick={() => append(blankQuestion())}>
          Add question
        </Button>
      </section>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>We couldn't save the task. Please try again.</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : 'Save task'}
        </Button>
      </div>
    </form>
  )
}
