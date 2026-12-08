/**
 * My dashboard — /participant (D1, D3, D4, D6, D7, D9). Figma "Dashboard: not
 * populated" 218-676, "populated" 218-711 and "Participant study dashboard"
 * 227-155. Completion %, earnings, milestones and falling-behind come straight
 * from get_participation_summary; nothing is calculated here (R-P5).
 */
import { Link } from 'react-router-dom'
import type { EnrolmentRow, ParticipationSummary } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { ProgressRing } from '@/components/shared/ProgressRing'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { WithdrawFromStudy } from '@/features/enrolments/WithdrawFromStudy'
import { NotificationList } from '@/features/notifications/NotificationList'
import { JoinByCode } from '@/features/progress/JoinByCode'
import { useMilestoneCelebration } from '@/features/progress/useMilestoneCelebration'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { latestEnrolment, useCurrentEnrolment, useParticipationSummary, useRecentCheckIns, useTodayTasks } from '@/features/progress/useParticipation'
import { useStudy } from '@/features/studies/useStudies'
import { formatDate, formatPence } from '@/lib/format'

const FREQUENCY: Record<string, string> = { daily: 'Daily', weekly: 'This week', once: 'One-off' }

function NotInAStudy({ latest }: { latest: EnrolmentRow | undefined }) {
  const { data: study } = useStudy(latest?.study_id)
  const rejected = latest?.status === 'rejected'

  return (
    <div className="flex flex-col gap-6">
      {latest?.status === 'withdrawn' ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <StatusBadge status="withdrawn">Withdrawn</StatusBadge>
            <h2 className="text-subsection font-semibold">{study ? `You've left ${study.title}` : "You've left your study"}</h2>
            {latest.withdrawn_at && <p className="text-muted-foreground">You withdrew on {formatDate(latest.withdrawn_at)}.</p>}
            <p className="text-muted-foreground">Any rewards you earned before leaving will still be given to you. You're welcome to join another study.</p>
          </CardContent>
        </Card>
      ) : rejected ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <StatusBadge status="rejected">Not successful</StatusBadge>
            <h2 className="text-subsection font-semibold">
              {study ? `Your application to ${study.title} wasn't successful` : "Your application wasn't successful"}
            </h2>
            {latest.rejection_reason && <p>{latest.rejection_reason}</p>}
            <p className="text-muted-foreground">Thank you for applying. You're welcome to join another study.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-start gap-2">
            <h2 className="text-subsection font-semibold">You're not taking part in a study yet</h2>
            <p className="text-muted-foreground">Scan a study's QR code, or enter the code from the poster or link below.</p>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent>
          <JoinByCode />
        </CardContent>
      </Card>
    </div>
  )
}

function Earnings({ summary }: { summary: ParticipationSummary }) {
  const below = summary.completion_percent < summary.payment_threshold_percent
  const next = summary.next_milestone
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>
          <h2>Earnings</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p>
          <span className="text-number font-semibold">{formatPence(summary.earned_pence)}</span>{' '}
          <span className="text-muted-foreground">earned so far</span>
        </p>
        {below && <p>Rewards start at {summary.payment_threshold_percent}% complete.</p>}
        {next ? (
          <p>
            Next reward at <span className="font-semibold">{next.completion_percent}%</span>: {next.title}
            {next.amount_pence ? ` (${formatPence(summary.earned_pence + next.amount_pence)} in total)` : ''}
          </p>
        ) : (
          summary.unlocked_milestones.length > 0 && <p>You've unlocked every reward in this study.</p>
        )}
        <Link to={ROUTES.participantRewards} className="w-fit font-semibold text-primary underline underline-offset-4">
          See all rewards
        </Link>
      </CardContent>
    </Card>
  )
}

function TodaysTasks({ enrolmentId }: { enrolmentId: string }) {
  const { data: tasks, isPending, isError, refetch } = useTodayTasks(enrolmentId)
  return (
    <section aria-labelledby="today-title" className="flex flex-col gap-4">
      <h2 id="today-title" className="text-section font-semibold">
        Today's tasks
      </h2>
      {isPending && <Loading label="Loading today's tasks…" />}
      {isError && <LoadError message="We couldn't load today's tasks." onRetry={() => void refetch()} />}
      {tasks && tasks.length === 0 && <p className="text-muted-foreground">Nothing to do today. Check back tomorrow.</p>}
      {tasks && tasks.length > 0 && (
        <ul className="flex flex-col gap-3">
          {tasks.map(({ task, is_done }) => (
            <li key={task.id}>
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-helper font-medium text-muted-foreground">{FREQUENCY[task.frequency]}</p>
                    <h3 className="font-semibold">{task.title}</h3>
                    {task.description && <p className="text-muted-foreground">{task.description}</p>}
                  </div>
                  {is_done ? (
                    <StatusBadge status="approved">Done</StatusBadge>
                  ) : (
                    <Button asChild>
                      <Link to={ROUTES.participantTask(task.id)} aria-label={`Start ${task.title}`}>
                        Start
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Figma "Recent check-ins": the latest responses with their date. */
function RecentCheckIns({ enrolmentId }: { enrolmentId: string }) {
  const { data, isPending, isError, refetch } = useRecentCheckIns(enrolmentId)
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-4">
      <h2 id="recent-title" className="text-section font-semibold">
        Recent check-ins
      </h2>
      {isPending && <Loading label="Loading your check-ins…" />}
      {isError && <LoadError message="We couldn't load your check-ins." onRetry={() => void refetch()} />}
      {data && data.length === 0 && <p className="text-muted-foreground">No check-ins yet. Your first one will show here.</p>}
      {data && data.length > 0 && (
        <Card className="py-0">
          <CardContent className="px-0">
            <ul>
              {data.map(({ response, task_title }) => (
                <li key={response.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-3 last:border-b-0">
                  <span className="flex flex-col">
                    <span className="font-semibold">{formatDate(response.due_date)}</span>
                    <span className="text-muted-foreground">{task_title}</span>
                  </span>
                  <StatusBadge status="approved">Done</StatusBadge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

function StudyDashboard({ enrolment }: { enrolment: EnrolmentRow }) {
  const { data: study } = useStudy(enrolment.study_id)
  const { data: summary, isPending, isError, refetch } = useParticipationSummary(enrolment.id)
  const fresh = useMilestoneCelebration(summary)

  return (
    <div className="flex flex-col gap-6">
      {study && <p className="text-subsection font-semibold">{study.title}</p>}
      <NotificationList />

      {fresh.length > 0 && (
        <Alert variant="success">
          <AlertTitle>{fresh.length === 1 ? 'You unlocked a reward!' : `You unlocked ${fresh.length} rewards!`}</AlertTitle>
          <AlertDescription>{fresh.map((m) => `${m.title} at ${m.completion_percent}%`).join(', ')}</AlertDescription>
        </Alert>
      )}

      {isPending && <Loading label="Loading your progress…" />}
      {isError && <LoadError message="We couldn't load your progress." onRetry={() => void refetch()} />}
      {summary && (
        <>
          {summary.completed_count === 0 && (
            <Alert variant="success">
              <AlertTitle>{study ? `Welcome to the ${study.title}` : 'Welcome to your study'}</AlertTitle>
              <AlertDescription>You've been approved. Your first check-in is ready below.</AlertDescription>
            </Alert>
          )}
          {summary.is_behind_schedule && (
            <Alert variant="warning">
              <AlertTitle>You've missed some tasks</AlertTitle>
              <AlertDescription>You missed a task in the last few days. Catch up today to keep your progress on track.</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>
                  <h2>Your progress</h2>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-6">
                <ProgressRing value={summary.completion_percent} />
                <p className="text-muted-foreground">
                  {summary.completed_count} of {summary.total_count} tasks done
                </p>
              </CardContent>
            </Card>
            <Earnings summary={summary} />
          </div>
        </>
      )}

      <TodaysTasks enrolmentId={enrolment.id} />
      <RecentCheckIns enrolmentId={enrolment.id} />

      <section aria-labelledby="leave-title" className="flex flex-col items-start gap-3 border-t border-border pt-6">
        <h2 id="leave-title" className="text-subsection font-semibold">
          Leaving the study
        </h2>
        <p className="text-muted-foreground">You can withdraw at any time. Taking part is your choice.</p>
        <WithdrawFromStudy enrolmentId={enrolment.id} stage="approved" studyTitle={study?.title} earnedPence={summary?.earned_pence} />
      </section>
    </div>
  )
}

export default function ParticipantDashboardPage() {
  const { data: enrolments, enrolment, isPending, isError, refetch } = useCurrentEnrolment()
  const { data: profile } = useCurrentProfile()

  return (
    <section aria-labelledby="dashboard-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        {profile && <p className="font-semibold text-muted-foreground">Welcome back, {profile.full_name}</p>}
        <h1 id="dashboard-title" className="text-hero font-semibold">
          My dashboard
        </h1>
      </div>
      {isPending && <Loading />}
      {isError && <LoadError onRetry={() => void refetch()} />}
      {enrolments && (enrolment ? <StudyDashboard enrolment={enrolment} /> : <NotInAStudy latest={latestEnrolment(enrolments)} />)}
    </section>
  )
}
