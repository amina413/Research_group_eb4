/**
 * Study overview — /researcher/studies/:studyId (B1 edit, B2 publish, B3/B4
 * QR codes, C6 recruitment dashboard).
 * - Draft: step 4 of the set-up flow, "Review and publish" (Figma 255-800).
 * - Just published: "Your study is published" with the QR code (Figma 262-1048).
 * - Live: the study dashboard (Figma 262-1233).
 */
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { StudyRow } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatTile } from '@/components/shared/StatTile'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { useStudyRewards } from '@/features/rewards/useRewards'
import { ParticipantProgress } from '@/features/studies/ParticipantProgress'
import { QuotaList } from '@/features/studies/Quotas'
import { RecruitmentSources, SignUpsBySource, SourceCard } from '@/features/studies/RecruitmentSources'
import { type EditDetailsState } from '@/features/studies/SetupSteps'
import { useStudyTasks } from '@/features/tasks/useTasks'
import { StudyForm } from '@/features/studies/StudyForm'
import { StudyLayout } from '@/features/studies/StudyLayout'
import { usePublishStudy, useRecruitmentSources, useStudyStats, useUpdateStudy } from '@/features/studies/useStudies'
import { formatDate, formatPence } from '@/lib/format'
import { StudyError } from '@/lib/errors'

function EditStudyDialog({ study, open, onOpenChange }: { study: StudyRow; open: boolean; onOpenChange: (open: boolean) => void }) {
  const update = useUpdateStudy(study.id)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit study details</DialogTitle>
          <DialogDescription>Changes show on the study page straight away.</DialogDescription>
        </DialogHeader>
        <StudyForm
          study={study}
          submitLabel="Save changes"
          pendingLabel="Saving…"
          isPending={update.isPending}
          onCancel={() => onOpenChange(false)}
          onSubmit={(input) => update.mutate(input, { onSuccess: () => onOpenChange(false) })}
          error={
            update.isError && (
              <Alert variant="destructive">
                <AlertDescription>We couldn't save your changes. Please try again.</AlertDescription>
              </Alert>
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}

function PublishDialog({
  study,
  open,
  onOpenChange,
  onPublished,
}: {
  study: StudyRow
  open: boolean
  onOpenChange: (open: boolean) => void
  onPublished: () => void
}) {
  const publish = usePublishStudy(study.id)
  const missingDates = publish.error instanceof StudyError && publish.error.code === 'missing_dates'

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) publish.reset()
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Publish your study?</DialogTitle>
          <DialogDescription>
            Participants can join as soon as it's published. The payment threshold and rewards are then locked.
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="font-semibold">Target</dt>
          <dd>{study.target_participants} participants</dd>
          <dt className="font-semibold">Runs</dt>
          <dd>
            {formatDate(study.start_date)} – {formatDate(study.end_date)}
          </dd>
          <dt className="font-semibold">Rewards start at</dt>
          <dd>{study.payment_threshold_percent}% complete</dd>
        </dl>
        {publish.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              {missingDates
                ? 'Add a start date and an end date before publishing.'
                : "We couldn't publish your study. Please try again."}
            </AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={publish.isPending}
            onClick={() =>
              publish.mutate(undefined, {
                onSuccess: () => {
                  onOpenChange(false)
                  onPublished()
                },
              })
            }
          >
            {publish.isPending ? 'Publishing…' : 'Publish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** One line of the review checklist. */
function ReviewItem({ label, value, ok, to, state }: { label: string; value: React.ReactNode; ok: boolean; to: string; state?: EditDetailsState }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 last:border-b-0">
      <div className="flex items-start gap-3">
        <span aria-hidden className={ok ? 'font-semibold text-primary' : 'font-semibold text-destructive'}>
          {ok ? '✓' : '!'}
        </span>
        <div className="flex flex-col">
          <span className="font-semibold">{label}</span>
          <span className={ok ? 'text-muted-foreground' : 'text-destructive'}>{value}</span>
        </div>
      </div>
      <Link to={to} state={state} className="font-semibold text-primary underline-offset-4 hover:underline" aria-label={`Change ${label.toLowerCase()}`}>
        Change
      </Link>
    </li>
  )
}

/** Step 4 for drafts: check everything, then publish (Figma 255-800). */
function ReviewAndPublish({ study, onPublish }: { study: StudyRow; onPublish: () => void }) {
  const tasks = useStudyTasks(study.id)
  const rewards = useStudyRewards(study.id)
  const stats = useStudyStats(study.id)
  if (tasks.isPending || rewards.isPending || stats.isPending) return <Loading label="Loading your study…" />
  if (tasks.isError || rewards.isError || stats.isError) {
    return <LoadError message="We couldn't load your study." onRetry={() => void Promise.all([tasks.refetch(), rewards.refetch(), stats.refetch()])} />
  }

  const onboardingQuestions = tasks.data.filter((t) => t.task.task_type === 'onboarding').flatMap((t) => t.questions).length
  const otherTasks = tasks.data.filter((t) => t.task.task_type !== 'onboarding').length
  const hasDates = Boolean(study.start_date && study.end_date)
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  return (
    <section aria-labelledby="review-title" className="flex flex-col gap-4">
      <h2 id="review-title" className="text-section font-semibold">
        Review and publish
      </h2>
      <p className="text-muted-foreground">
        Check your study before it goes live. Once published, participants can join and the payment threshold and rewards are locked.
      </p>
      <Card>
        <CardContent>
          <ul>
            <ReviewItem
              label="Study details"
              ok={hasDates}
              value={hasDates ? `${study.target_participants} participants · ${formatDate(study.start_date)} – ${formatDate(study.end_date)}` : 'Add a start date and an end date'}
              to={ROUTES.researcherStudy(study.id)}
              state={{ editDetails: true }}
            />
            <ReviewItem
              label="Onboarding questions"
              ok={onboardingQuestions > 0}
              value={onboardingQuestions > 0 ? plural(onboardingQuestions, 'question', 'questions') : 'Add at least one question'}
              to={ROUTES.researcherStudyTasks(study.id)}
            />
            <ReviewItem
              label="Tasks and surveys"
              ok={otherTasks > 0}
              value={otherTasks > 0 ? plural(otherTasks, 'task', 'tasks') : 'Add a task so participants can make progress'}
              to={ROUTES.researcherStudyTasks(study.id)}
            />
            <ReviewItem
              label="Quotas"
              ok
              value={stats.data.quotas.length > 0 ? plural(stats.data.quotas.length, 'quota', 'quotas') : 'None (optional)'}
              to={ROUTES.researcherStudyTasks(study.id)}
            />
            <ReviewItem
              label="Rewards"
              ok={rewards.data.length > 0}
              value={rewards.data.length > 0 ? `${plural(rewards.data.length, 'milestone', 'milestones')} · from ${study.payment_threshold_percent}% complete` : 'Add at least one milestone reward'}
              to={ROUTES.researcherStudyRewards(study.id)}
            />
          </ul>
        </CardContent>
      </Card>
      <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-6">
        <Button asChild variant="outline">
          <Link to={ROUTES.researcherStudyRewards(study.id)}>Back: Rewards</Link>
        </Button>
        <Button onClick={onPublish}>Publish study</Button>
      </div>
    </section>
  )
}

/** Shown straight after publishing (Figma 262-1048). */
function Published({ study, onDone }: { study: StudyRow; onDone: () => void }) {
  const sources = useRecruitmentSources(study.id)
  const main = sources.data?.find((s) => s.is_default) ?? sources.data?.[0]
  return (
    <section aria-labelledby="published-title" className="flex flex-col gap-6">
      <Alert variant="success">
        <AlertTitle>
          <h2 id="published-title">Your study is published</h2>
        </AlertTitle>
        <AlertDescription>Participants can join now. Share the link or QR code to start recruiting.</AlertDescription>
      </Alert>
      {sources.isPending && <Loading label="Loading QR code…" />}
      {sources.isError && <LoadError message="We couldn't load the QR code." onRetry={() => void sources.refetch()} />}
      {main && <SourceCard source={main} study={study} />}
      <div className="flex flex-wrap gap-2">
        <Button onClick={onDone}>Go to study dashboard</Button>
        <Button asChild variant="outline">
          <Link to={ROUTES.researcher}>Back to my studies</Link>
        </Button>
      </div>
    </section>
  )
}

/** The live study's dashboard (Figma 262-1233). */
function Dashboard({ study }: { study: StudyRow }) {
  const stats = useStudyStats(study.id)
  const sources = useRecruitmentSources(study.id)
  const percent = Math.min(100, Math.round((study.approved_count / study.target_participants) * 100))
  const placesLeft = Math.max(0, study.target_participants - study.approved_count)

  return (
    <div className="flex flex-col gap-8">
      {study.status === 'full' && (
        <Alert variant="warning">
          <AlertTitle>Recruitment closed</AlertTitle>
          <AlertDescription>The study reached its target, so the study page now shows "study full".</AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="recruitment-title" className="flex flex-col gap-4">
        <h2 id="recruitment-title" className="text-section font-semibold">
          Recruitment
        </h2>
        {stats.isPending && <Loading label="Loading numbers…" />}
        {stats.isError && <LoadError message="We couldn't load the numbers." onRetry={() => void stats.refetch()} />}
        {stats.data && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Applied" value={stats.data.applied} />
            <StatTile
              label="Waiting for review"
              value={
                <Link to={ROUTES.researcherStudyParticipants(study.id)} className="text-primary underline-offset-4 hover:underline">
                  {stats.data.pending}
                </Link>
              }
            />
            <StatTile label="Approved / target" value={`${study.approved_count} / ${study.target_participants}`} />
            <StatTile label="Places left" value={placesLeft} />
            <StatTile label="Active this week" value={stats.data.active_this_week} />
            <StatTile label="Withdrawn" value={stats.data.withdrawn} />
            <StatTile
              label="Total owed"
              value={
                <Link to={ROUTES.researcherStudyRewards(study.id)} className="text-primary underline-offset-4 hover:underline">
                  {formatPence(stats.data.rewards_owed_pence)}
                </Link>
              }
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-helper">
            <span id="recruit-progress-label" className="font-medium">
              Recruitment progress
            </span>
            <span>{percent}%</span>
          </div>
          <Progress value={percent} aria-labelledby="recruit-progress-label" />
        </div>
      </section>

      <section aria-labelledby="progress-title" className="flex flex-col gap-4">
        <h2 id="progress-title" className="text-section font-semibold">
          Participant progress
        </h2>
        <Card>
          <CardContent>
            <ParticipantProgress studyId={study.id} />
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>
              <h2>Sign-ups by source</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>{stats.data ? <SignUpsBySource bySource={stats.data.by_source} /> : <Loading />}</CardContent>
        </Card>

        <section aria-labelledby="share-title" className="flex flex-col gap-4">
          <h2 id="share-title" className="text-section font-semibold">
            QR codes and links
          </h2>
          {sources.isPending && <Loading label="Loading QR codes…" />}
          {sources.isError && <LoadError message="We couldn't load the QR codes." onRetry={() => void sources.refetch()} />}
          {sources.data && <RecruitmentSources study={study} sources={sources.data} />}
        </section>
      </div>

      <section aria-labelledby="quotas-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="quotas-title" className="text-section font-semibold">
            Quotas
          </h2>
          <Link to={ROUTES.researcherStudyTasks(study.id)} className="font-semibold text-primary underline-offset-4 hover:underline">
            Change quotas
          </Link>
        </div>
        <Card>
          <CardContent>{stats.data ? <QuotaList quotas={stats.data.quotas} maxParticipants={study.target_participants} /> : <Loading label="Loading quotas…" />}</CardContent>
        </Card>
      </section>

      <StudyDetails study={study} />
    </div>
  )
}

function StudyDetails({ study }: { study: StudyRow }) {
  return (
    <section aria-labelledby="details-title" className="flex flex-col gap-4">
      <h2 id="details-title" className="text-section font-semibold">
        Study details
      </h2>
      <Card>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]">
            <dt className="font-semibold">Description</dt>
            <dd>{study.description ?? <span className="text-muted-foreground">Not set</span>}</dd>
            <dt className="font-semibold">Who can take part</dt>
            <dd>{study.eligibility_criteria ?? <span className="text-muted-foreground">Not set</span>}</dd>
            <dt className="font-semibold">Runs</dt>
            <dd>
              {formatDate(study.start_date)} – {formatDate(study.end_date)}
            </dd>
            <dt className="font-semibold">Payment threshold</dt>
            <dd>{study.payment_threshold_percent}% complete</dd>
            <dt className="font-semibold">Public contact</dt>
            <dd>
              {study.contact_name || study.contact_email ? (
                [study.contact_name, study.contact_email].filter(Boolean).join(' · ')
              ) : (
                <span className="text-muted-foreground">Not set</span>
              )}
            </dd>
          </dl>
        </CardContent>
      </Card>
    </section>
  )
}

export default function StudyOverviewPage() {
  const location = useLocation()
  const [editingByHand, setEditingByHand] = useState(false)
  // Step 1 links here with { editDetails: true }; closing remembers which visit it was for.
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const askedToEdit = Boolean((location.state as EditDetailsState | null)?.editDetails) && closedFor !== location.key
  const [publishing, setPublishing] = useState(false)
  const [justPublished, setJustPublished] = useState(false)

  return (
    <StudyLayout
      section="Study overview"
      setupStep={4}
      actions={() => (
        <Button variant="outline" onClick={() => setEditingByHand(true)}>
          Edit details
        </Button>
      )}
    >
      {(study) => (
        <>
          {justPublished ? (
            <Published study={study} onDone={() => setJustPublished(false)} />
          ) : study.status === 'draft' ? (
            <>
              <ReviewAndPublish study={study} onPublish={() => setPublishing(true)} />
              <StudyDetails study={study} />
            </>
          ) : (
            <Dashboard study={study} />
          )}
          <EditStudyDialog
            study={study}
            open={editingByHand || askedToEdit}
            onOpenChange={(open) => {
              setEditingByHand(open)
              if (!open) setClosedFor(location.key)
            }}
          />
          <PublishDialog study={study} open={publishing} onOpenChange={setPublishing} onPublished={() => setJustPublished(true)} />
        </>
      )}
    </StudyLayout>
  )
}
