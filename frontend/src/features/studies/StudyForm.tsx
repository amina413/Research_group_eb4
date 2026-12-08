/**
 * Study details form (B1), used by "Set up a study" and "Edit details".
 * Figma "Set up a study" 239-850 and its error state 250-399.
 * Dates are optional while drafting but needed to publish (R-M3). The payment
 * threshold is locked once the study is published (R-M7).
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import type { StudyRow } from '@contract/database.types'
import { ErrorSummary } from '@/components/shared/ErrorSummary'
import { FieldError } from '@/components/shared/FieldError'
import { TextField } from '@/components/shared/TextField'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { StudyInput } from '@/services/types'

export const MILESTONE_STEP = 10
const THRESHOLDS = Array.from({ length: 100 / MILESTONE_STEP + 1 }, (_, i) => i * MILESTONE_STEP)

const studySchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a study title').max(200, 'Keep the title under 200 characters'),
    description: z.string().max(5000, 'Keep the description under 5000 characters'),
    eligibility_criteria: z.string().max(2000, 'Keep the eligibility criteria under 2000 characters'),
    target_participants: z
      .string()
      .refine((v) => /^\d+$/.test(v.trim()) && Number(v) >= 1, 'Enter a whole number of participants, 1 or more')
      .refine((v) => Number(v) <= 10000, 'Enter 10,000 participants or fewer'),
    start_date: z.string(),
    end_date: z.string(),
    payment_threshold_percent: z.string(),
    contact_name: z.string().max(200, 'Keep the name under 200 characters'),
    contact_email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email address, like name@example.ac.uk'),
  })
  .refine((v) => !v.start_date || !v.end_date || v.end_date > v.start_date, {
    path: ['end_date'],
    message: 'The end date must be after the start date',
  })

type StudyFormValues = z.infer<typeof studySchema>

function toValues(study?: StudyRow): StudyFormValues {
  return {
    title: study?.title ?? '',
    description: study?.description ?? '',
    eligibility_criteria: study?.eligibility_criteria ?? '',
    target_participants: study ? String(study.target_participants) : '',
    start_date: study?.start_date ?? '',
    end_date: study?.end_date ?? '',
    payment_threshold_percent: String(study?.payment_threshold_percent ?? 0),
    contact_name: study?.contact_name ?? '',
    contact_email: study?.contact_email ?? '',
  }
}

function toInput(v: StudyFormValues): StudyInput {
  const orNull = (s: string) => (s.trim() === '' ? null : s.trim())
  return {
    title: v.title.trim(),
    description: orNull(v.description),
    eligibility_criteria: orNull(v.eligibility_criteria),
    target_participants: Number(v.target_participants),
    start_date: orNull(v.start_date),
    end_date: orNull(v.end_date),
    payment_threshold_percent: Number(v.payment_threshold_percent),
    contact_name: orNull(v.contact_name),
    contact_email: orNull(v.contact_email),
  }
}

interface StudyFormProps {
  study?: StudyRow
  submitLabel: string
  pendingLabel: string
  isPending: boolean
  onSubmit: (input: StudyInput) => void
  onCancel?: () => void
  /** Form-level error from the server. */
  error?: React.ReactNode
}

export function StudyForm({ study, submitLabel, pendingLabel, isPending, onSubmit, onCancel, error }: StudyFormProps) {
  const thresholdLocked = Boolean(study && study.status !== 'draft')
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitted },
  } = useForm<StudyFormValues>({ resolver: zodResolver(studySchema), defaultValues: toValues(study) })

  const messages = Object.values(errors).flatMap((e) => (e?.message ? [e.message] : []))

  return (
    <form noValidate onSubmit={handleSubmit((v) => onSubmit(toInput(v)))} className="flex flex-col gap-6">
      {isSubmitted && <ErrorSummary errors={messages} />}

      <TextField id="study-title" label="Study title" error={errors.title?.message} {...register('title')} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="study-description">
          <span>
            Description <span className="font-normal text-muted-foreground">(shown on the study page)</span>
          </span>
        </Label>
        <Textarea
          id="study-description"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? 'study-description-error' : undefined}
          {...register('description')}
        />
        {errors.description && <FieldError id="study-description-error">{errors.description.message}</FieldError>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="study-eligibility">
          <span>
            Who can take part <span className="font-normal text-muted-foreground">(optional)</span>
          </span>
        </Label>
        <Textarea
          id="study-eligibility"
          placeholder="e.g. Aged 18+, owns a smartphone."
          aria-invalid={errors.eligibility_criteria ? true : undefined}
          aria-describedby={errors.eligibility_criteria ? 'study-eligibility-error' : undefined}
          {...register('eligibility_criteria')}
        />
        {errors.eligibility_criteria && <FieldError id="study-eligibility-error">{errors.eligibility_criteria.message}</FieldError>}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          id="study-target"
          label="Target number of participants"
          inputMode="numeric"
          error={errors.target_participants?.message}
          {...register('target_participants')}
        />
        <Controller
          name="payment_threshold_percent"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <Label htmlFor="study-threshold">Payment threshold</Label>
              <Select value={field.value} onValueChange={field.onChange} disabled={thresholdLocked}>
                <SelectTrigger id="study-threshold" className="w-full" aria-describedby="study-threshold-hint">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {THRESHOLDS.map((t) => (
                    <SelectItem key={t} value={String(t)}>
                      {t}% complete
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p id="study-threshold-hint" className="text-helper text-muted-foreground">
                {thresholdLocked
                  ? 'Locked because the study is published.'
                  : 'Participants earn nothing until they reach this. Rewards are set per 10% on the Rewards tab.'}
              </p>
            </div>
          )}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">Study dates</legend>
        <p className="text-helper text-muted-foreground">You can save without dates, but you need both to publish.</p>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField id="study-start" label="Start date" type="date" error={errors.start_date?.message} {...register('start_date')} />
          <TextField id="study-end" label="End date" type="date" error={errors.end_date?.message} {...register('end_date')} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">Public contact (optional)</legend>
        <p className="text-helper text-muted-foreground">
          Shown on the study page so people know who runs it and how to ask questions. Your account details are never shown.
        </p>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField id="study-contact-name" label="Name" placeholder="e.g. Dr A. Smith, School of Psychology" error={errors.contact_name?.message} {...register('contact_name')} />
          <TextField id="study-contact-email" label="Email" type="email" error={errors.contact_email?.message} {...register('contact_email')} />
        </div>
      </fieldset>

      {error}

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  )
}
