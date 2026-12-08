/**
 * My rewards — /participant/rewards (D4, D5). One row per milestone; status
 * comes from get_participation_summary (unlocked / issued) and anything not in
 * it is still locked. Amounts are the payment for each step (R-M4); the total
 * is earned_pence as returned (R-P5). After withdrawing (R-R10) the page still
 * shows the rewards earned before leaving.
 */
import { Link } from 'react-router-dom'
import type { EnrolmentRow, RewardRow } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { EmptyState } from '@/components/shared/EmptyState'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatTile } from '@/components/shared/StatTile'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { latestEnrolment, useCurrentEnrolment, useParticipationSummary } from '@/features/progress/useParticipation'
import { useStudyRewards } from '@/features/rewards/useRewards'
import { formatPence } from '@/lib/format'

const TYPE_LABEL: Record<RewardRow['reward_type'], string> = { voucher: 'Voucher', badge: 'Badge', device: 'Keep the device' }

function Rewards({ enrolment }: { enrolment: EnrolmentRow }) {
  const summary = useParticipationSummary(enrolment.id)
  const rewards = useStudyRewards(enrolment.study_id)

  if (summary.isPending || rewards.isPending) return <Loading label="Loading your rewards…" />
  if (summary.isError || rewards.isError) {
    return <LoadError message="We couldn't load your rewards." onRetry={() => void Promise.all([summary.refetch(), rewards.refetch()])} />
  }

  const s = summary.data
  const milestones = rewards.data.filter((r) => r.completion_percent >= s.payment_threshold_percent)
  const status = (r: RewardRow) => s.unlocked_milestones.find((m) => m.reward_id === r.id)?.status ?? 'locked'
  const withdrawn = enrolment.status === 'withdrawn'

  return (
    <div className="flex flex-col gap-6">
      {withdrawn && (
        <Alert>
          <AlertDescription>You've left this study. Rewards you unlocked before leaving will still be handed over.</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Earned so far" value={formatPence(s.earned_pence)} />
        <StatTile label="Complete" value={`${s.completion_percent}%`} />
        <StatTile label="Rewards start at" value={`${s.payment_threshold_percent}%`} />
      </div>

      {milestones.length === 0 ? (
        <EmptyState message="This study has no rewards set up yet." />
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Milestone</TableHead>
                  <TableHead>Reward</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {milestones.map((r) => {
                  const isNext = !withdrawn && s.next_milestone?.reward_id === r.id
                  return (
                    <TableRow key={r.id} aria-current={isNext ? 'step' : undefined} className={isNext ? 'bg-muted' : undefined}>
                      <TableCell className="font-semibold">{r.completion_percent}%</TableCell>
                      <TableCell className="whitespace-normal">
                        {r.title}
                        <span className="block text-helper text-muted-foreground">{TYPE_LABEL[r.reward_type]}</span>
                      </TableCell>
                      <TableCell>{r.amount_pence ? formatPence(r.amount_pence) : '—'}</TableCell>
                      <TableCell>
                        <StatusBadge status={status(r)} />
                        {isNext && <span className="ml-2 text-helper font-medium">Next</span>}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
      <p className="text-helper text-muted-foreground">
        Unlocked rewards are handed over by the research team. They show as Issued once you have them.
      </p>
    </div>
  )
}

export default function ParticipantRewardsPage() {
  const { data: enrolments, enrolment: current, isPending, isError, refetch } = useCurrentEnrolment()
  const latest = enrolments ? latestEnrolment(enrolments) : undefined
  const enrolment = current ?? (latest?.status === 'withdrawn' ? latest : undefined)

  return (
    <section aria-labelledby="rewards-title" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link to={ROUTES.participant} className="w-fit font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
          ← My dashboard
        </Link>
        <h1 id="rewards-title" className="text-hero font-semibold">
          My rewards
        </h1>
      </header>
      {isPending && <Loading />}
      {isError && <LoadError onRetry={() => void refetch()} />}
      {!isPending && !isError && !enrolment && (
        <EmptyState message="Rewards appear here once you're taking part in a study.">
          <Button asChild>
            <Link to={ROUTES.participant}>Back to my dashboard</Link>
          </Button>
        </EmptyState>
      )}
      {enrolment && <Rewards enrolment={enrolment} />}
    </section>
  )
}
