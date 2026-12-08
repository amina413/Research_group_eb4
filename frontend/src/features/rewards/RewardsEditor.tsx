/**
 * Milestone rewards (B7): payment threshold plus at most one reward per 10%
 * milestone at or above it (R-M4, R-M6). `device` only at 100% (R-M5).
 * Amounts are the payment for that step; the running total and budget are
 * shown for planning. Read-only once the study is published (R-M7).
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import type { RewardRow, RewardType, StudyRow } from '@contract/database.types'
import { ErrorSummary } from '@/components/shared/ErrorSummary'
import { FieldError } from '@/components/shared/FieldError'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { MILESTONE_STEP } from '@/features/studies/StudyForm'
import { formatPence } from '@/lib/format'
import type { RewardsInput } from '@/services/types'

const MILESTONES = Array.from({ length: 100 / MILESTONE_STEP }, (_, i) => (i + 1) * MILESTONE_STEP)
const THRESHOLDS = [0, ...MILESTONES]
const TYPE_LABEL: Record<RewardType, string> = { voucher: 'Voucher', badge: 'Badge', device: 'Keep the device' }

const rowSchema = z.object({
  percent: z.number(),
  enabled: z.boolean(),
  title: z.string(),
  reward_type: z.enum(['voucher', 'badge', 'device']),
  amount: z.string(),
})

const rewardsSchema = z
  .object({ threshold: z.string(), rows: z.array(rowSchema) })
  .superRefine((v, ctx) => {
    const threshold = Number(v.threshold)
    v.rows.forEach((r, i) => {
      if (!r.enabled || r.percent < threshold) return
      if (!r.title.trim()) ctx.addIssue({ code: 'custom', path: ['rows', i, 'title'], message: `${r.percent}%: enter a reward name` })
      if (r.reward_type === 'device' && r.percent !== 100) ctx.addIssue({ code: 'custom', path: ['rows', i, 'reward_type'], message: `${r.percent}%: keeping the device is only for 100%` })
      const amount = r.amount.trim()
      const valid = /^\d+(\.\d{1,2})?$/.test(amount)
      if (r.reward_type === 'voucher' && !valid) ctx.addIssue({ code: 'custom', path: ['rows', i, 'amount'], message: `${r.percent}%: enter an amount in pounds, e.g. 5 or 7.50` })
      if (r.reward_type === 'device' && amount && !valid) ctx.addIssue({ code: 'custom', path: ['rows', i, 'amount'], message: `${r.percent}%: enter the final payment in pounds, or leave it blank` })
    })
  })

type RewardsFormValues = z.infer<typeof rewardsSchema>

function toValues(study: StudyRow, rewards: RewardRow[]): RewardsFormValues {
  return {
    threshold: String(study.payment_threshold_percent),
    rows: MILESTONES.map((percent) => {
      const r = rewards.find((x) => x.completion_percent === percent)
      return {
        percent,
        enabled: Boolean(r),
        title: r?.title ?? '',
        reward_type: r?.reward_type ?? (percent === 100 ? 'device' : 'voucher'),
        amount: r?.amount_pence != null ? String(r.amount_pence / 100) : '',
      }
    }),
  }
}

/** Cumulative sums: [1, 2, 3] → [1, 3, 6]. */
function runningTotals(values: number[]): number[] {
  return values.reduce<number[]>((acc, v) => [...acc, (acc.at(-1) ?? 0) + v], [])
}

/** "7.50" → 750; blank or not a number → null. */
function toPence(amount: string): number | null {
  const n = Number(amount)
  return amount.trim() === '' || !Number.isFinite(n) ? null : Math.round(n * 100)
}

function toInput(v: RewardsFormValues): RewardsInput {
  const threshold = Number(v.threshold)
  return {
    payment_threshold_percent: threshold,
    rewards: v.rows
      .filter((r) => r.enabled && r.percent >= threshold)
      .map((r) => ({
        completion_percent: r.percent,
        title: r.title.trim(),
        description: null,
        reward_type: r.reward_type,
        amount_pence: r.reward_type === 'badge' ? null : toPence(r.amount),
      })),
  }
}

/** Read-only view for a published study. */
export function RewardsSummary({ study, rewards }: { study: StudyRow; rewards: RewardRow[] }) {
  const totals = runningTotals(rewards.map((r) => r.amount_pence ?? 0))
  return (
    <div className="flex flex-col gap-4">
      <Alert variant="warning">
        <AlertDescription>Rewards and the payment threshold are locked because the study is published.</AlertDescription>
      </Alert>
      <p>
        Rewards start at <span className="font-semibold">{study.payment_threshold_percent}%</span> complete.
      </p>
      {rewards.length === 0 ? (
        <p className="text-muted-foreground">This study has no rewards.</p>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Milestone</TableHead>
                  <TableHead>Reward</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Running total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rewards.map((r, i) => {
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-semibold">{r.completion_percent}%</TableCell>
                      <TableCell className="whitespace-normal">
                        {r.title}
                        <span className="block text-helper text-muted-foreground">{TYPE_LABEL[r.reward_type]}</span>
                      </TableCell>
                      <TableCell>{r.amount_pence != null ? formatPence(r.amount_pence) : '—'}</TableCell>
                      <TableCell>{formatPence(totals[i])}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

interface RewardsEditorProps {
  study: StudyRow
  rewards: RewardRow[]
  isPending: boolean
  error: boolean
  saved: boolean
  onSave: (input: RewardsInput) => void
}

export function RewardsEditor({ study, rewards, isPending, error, saved, onSave }: RewardsEditorProps) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<RewardsFormValues>({ resolver: zodResolver(rewardsSchema), defaultValues: toValues(study, rewards) })
  const threshold = Number(useWatch({ control, name: 'threshold' }))
  const rows = useWatch({ control, name: 'rows' })

  const messages = MILESTONES.flatMap((_, i) => {
    const r = errors.rows?.[i]
    return r ? [r.title?.message, r.reward_type?.message, r.amount?.message].filter((m): m is string => Boolean(m)) : []
  })
  const isActive = (r: RewardsFormValues['rows'][number]) => r.enabled && r.percent >= threshold
  const payments = rows.map((r) => (isActive(r) && r.reward_type !== 'badge' ? (toPence(r.amount) ?? 0) : 0))
  const totals = runningTotals(payments)
  const perParticipant = totals.at(-1) ?? 0

  return (
    <form noValidate onSubmit={handleSubmit((v) => onSave(toInput(v)))} className="flex flex-col gap-6">
      {isSubmitted && <ErrorSummary errors={messages} />}
      {saved && (
        <Alert variant="success">
          <AlertDescription>Rewards saved.</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-col gap-2">
          <Controller
            control={control}
            name="threshold"
            render={({ field }) => (
              <div className="flex flex-col gap-2 sm:max-w-80">
                <Label htmlFor="rewards-threshold">Payment threshold</Label>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="rewards-threshold" className="w-full" aria-describedby="rewards-threshold-hint">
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
              </div>
            )}
          />
          <p id="rewards-threshold-hint" className="text-helper text-muted-foreground">
            Participants earn nothing until they reach this. Milestones below it can't have a reward.
          </p>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Milestone</TableHead>
                <TableHead>Reward name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Payment (£)</TableHead>
                <TableHead>Running total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MILESTONES.map((percent, i) => {
                const row = rows[i]
                const below = percent < threshold
                const active = isActive(row)
                const e = errors.rows?.[i]
                const types: RewardType[] = percent === 100 ? ['voucher', 'badge', 'device'] : ['voucher', 'badge']
                return (
                  <TableRow key={percent} className={below ? 'text-muted-foreground' : undefined}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Controller
                          control={control}
                          name={`rows.${i}.enabled`}
                          render={({ field }) => (
                            <Checkbox
                              id={`reward-${percent}`}
                              checked={active}
                              disabled={below}
                              onCheckedChange={(v) => field.onChange(v === true)}
                              aria-label={`Reward at ${percent}%`}
                            />
                          )}
                        />
                        <span className="font-semibold">{percent}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="min-w-48">
                      {active ? (
                        <>
                          <Input
                            aria-label={`Reward name at ${percent}%`}
                            placeholder={percent === 100 ? 'e.g. Keep your wearable' : 'e.g. £5 voucher'}
                            aria-invalid={e?.title ? true : undefined}
                            {...register(`rows.${i}.title`)}
                          />
                          {e?.title && <FieldError className="mt-1">Enter a name</FieldError>}
                        </>
                      ) : (
                        <span>{below ? 'Below threshold' : 'No reward'}</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-40">
                      {active && (
                        <Select value={row.reward_type} onValueChange={(v) => setValue(`rows.${i}.reward_type`, v as RewardType)}>
                          <SelectTrigger aria-label={`Reward type at ${percent}%`} className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {types.map((t) => (
                              <SelectItem key={t} value={t}>
                                {TYPE_LABEL[t]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell className="min-w-32">
                      {active && row.reward_type !== 'badge' && (
                        <>
                          <Input
                            inputMode="decimal"
                            aria-label={`Payment in pounds at ${percent}%`}
                            placeholder={row.reward_type === 'device' ? 'Optional' : undefined}
                            aria-invalid={e?.amount ? true : undefined}
                            {...register(`rows.${i}.amount`)}
                          />
                          {e?.amount && <FieldError className="mt-1">Check the amount</FieldError>}
                        </>
                      )}
                    </TableCell>
                    <TableCell>{active ? formatPence(totals[i]) : ''}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="font-semibold">
        Budget: {formatPence(perParticipant)} maximum per participant × {study.target_participants} participants ={' '}
        {formatPence(perParticipant * study.target_participants)}
      </p>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>We couldn't save the rewards. Please check them and try again.</AlertDescription>
        </Alert>
      )}
      <Button type="submit" className="self-end" disabled={isPending}>
        {isPending ? 'Saving…' : 'Save rewards'}
      </Button>
    </form>
  )
}
