/**
 * Study overview — /researcher/studies/:studyId (B1 edit, B2 publish, B3/B4
 * QR codes, C6 recruitment dashboard). No high-fidelity design: built from the
 * "Researcher study dashboard" and "Publish success / share" gap notes (06 §1).
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { StudyRow } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatTile } from '@/components/shared/StatTile'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { QuotaEditor } from '@/features/studies/Quotas'
import { RecruitmentSources, SignUpsBySource } from '@/features/studies/RecruitmentSources'
import { useOnboardingQuestions } from '@/features/enrolments/useEnrolments'
import { StudyForm } from '@/features/studies/StudyForm'
import { StudyLayout } from '@/features/studies/StudyLayout'
import { usePublishStudy, useRecruitmentSources, useStudyStats, useUpdateStudy } from '@/features/studies/useStudies'
import { formatDate } from '@/lib/format'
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

function Overview({ study, justPublished }: { study: StudyRow; justPublished: boolean }) {
  const stats = useStudyStats(study.id)
  const sources = useRecruitmentSources(study.id)
  const onboarding = useOnboardingQuestions(study.id)
  const percent = Math.min(100, Math.round((study.approved_count / study.target_participants) * 100))
  const placesLeft = Math.max(0, study.target_participants - study.approved_count)

  return (
    <div className="flex flex-col gap-8">
      {justPublished && (
        <Alert variant="success">
          <AlertTitle>Your study is live</AlertTitle>
          <AlertDescription>Share the link or QR code below to start recruiting.</AlertDescription>
        </Alert>
      )}
      {study.status === 'draft' && (
        <Alert variant="warning">
          <AlertTitle>This study is a draft</AlertTitle>
          <AlertDescription>
            <p>
              Check the <Link to={ROUTES.researcherStudyTasks(study.id)}>tasks</Link> and{' '}
              <Link to={ROUTES.researcherStudyRewards(study.id)}>rewards</Link>, then publish. The QR codes below won't
              accept sign-ups until then.
            </p>
          </AlertDescription>
        </Alert>
      )}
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
        <h2 id="quotas-title" className="text-section font-semibold">
          Quotas
        </h2>
        <Card>
          <CardContent>
            {stats.data && onboarding.isSuccess ? (
              <QuotaEditor studyId={study.id} quotas={stats.data.quotas} questions={onboarding.data?.questions ?? []} />
            ) : (
              <Loading label="Loading quotas…" />
            )}
          </CardContent>
        </Card>
      </section>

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
    </div>
  )
}

export default function StudyOverviewPage() {
  const [editing, setEditing] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [justPublished, setJustPublished] = useState(false)

  return (
    <StudyLayout
      section="Study overview"
      actions={(study) => (
        <>
          <Button variant="outline" onClick={() => setEditing(true)}>
            Edit details
          </Button>
          {study.status === 'draft' && <Button onClick={() => setPublishing(true)}>Publish study</Button>}
        </>
      )}
    >
      {(study) => (
        <>
          <Overview study={study} justPublished={justPublished} />
          <EditStudyDialog study={study} open={editing} onOpenChange={setEditing} />
          <PublishDialog study={study} open={publishing} onOpenChange={setPublishing} onPublished={() => setJustPublished(true)} />
        </>
      )}
    </StudyLayout>
  )
}
