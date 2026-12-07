/**
 * Study landing page — /join/:code (C1, C2).
 * Figma: "Study landing page" 69-1190 and "Study landing page: closed" 69-1452.
 * Data only via get_study_by_source_code (rule R-X5).
 */
import { Link, useParams } from 'react-router-dom'
import type { StudyLandingInfo } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { setPendingSourceCode } from '@/features/auth/pendingSourceCode'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { landingView } from '@/features/studies/landingView'
import { useStudyLanding } from '@/features/studies/useStudyLanding'
import { formatDate, formatPence } from '@/lib/format'

function BackToHome() {
  return (
    <Button asChild variant="outline" className="self-start">
      <Link to={ROUTES.home}>Back to home</Link>
    </Button>
  )
}

function InfoPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="whitespace-pre-line">{children}</CardContent>
    </Card>
  )
}

/** Join card for a recruiting study. Signed out → sign up (keeps ?code=); participant → onboarding (C3). */
function JoinCard({ code, study }: { code: string; study: StudyLandingInfo }) {
  const spotsLeft = study.spots_left
  const { data: profile, isPending } = useCurrentProfile()
  const registerHref = `${ROUTES.register}?code=${encodeURIComponent(code)}`

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <p className="text-number font-semibold">
          {spotsLeft} {spotsLeft === 1 ? 'place' : 'places'} left
        </p>
        <MaxReward study={study} />
        {isPending ? null : profile === null ? (
          <Button asChild>
            <Link to={registerHref}>Join this study</Link>
          </Button>
        ) : profile?.role === 'participant' ? (
          <Button asChild>
            <Link to={ROUTES.onboarding(study.study_id)} onClick={() => setPendingSourceCode(code)}>
              Join this study
            </Link>
          </Button>
        ) : (
          <p className="font-semibold">This page is for participants.</p>
        )}
      </CardContent>
    </Card>
  )
}

/** "Earn up to £X" — the total comes from get_study_by_source_code (R-P5). */
function MaxReward({ study }: { study: StudyLandingInfo }) {
  if (study.max_reward_pence <= 0 && !study.includes_device) return null
  return (
    <p className="text-subsection font-semibold">
      {study.max_reward_pence > 0 ? `Earn up to ${formatPence(study.max_reward_pence)}` : 'Earn rewards'}
      {study.includes_device && <span className="block text-body font-normal text-muted-foreground">and keep the device if you finish</span>}
    </p>
  )
}

/** Public contact the researcher chose to show (never profile data, R-X5). */
function Contact({ study }: { study: StudyLandingInfo }) {
  if (!study.contact_email) return null
  return (
    <p>
      Questions? Email{' '}
      <a href={`mailto:${study.contact_email}`} className="font-semibold text-primary underline underline-offset-4">
        {study.contact_email}
      </a>
    </p>
  )
}

/** Shown instead of the join card when the study isn't taking sign-ups. */
function NotAcceptingPanel({ title, text, study }: { title: string; text: string; study: StudyLandingInfo }) {
  return (
    <section
      aria-labelledby="not-accepting-title"
      className="flex flex-col gap-2 rounded-md bg-card p-6 ring-1 ring-border"
    >
      <h2 id="not-accepting-title" className="text-subsection font-semibold">
        {title}
      </h2>
      <p>{text}</p>
      <Contact study={study} />
    </section>
  )
}

function StudyHeader({ study }: { study: StudyLandingInfo }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 id="study-title" className="text-hero font-semibold">
        {study.title}
      </h1>
      {study.contact_name && <p className="text-muted-foreground">Run by {study.contact_name}</p>}
    </header>
  )
}

function Description({ study }: { study: StudyLandingInfo }) {
  return study.description ? <InfoPanel title="About this study">{study.description}</InfoPanel> : null
}

export default function JoinPage() {
  const { code = '' } = useParams()
  const { data: study, isPending, isError, refetch } = useStudyLanding(code)

  if (isPending) {
    return (
      <p role="status" aria-live="polite" className="text-muted-foreground">
        Loading study…
      </p>
    )
  }

  if (isError) {
    return (
      <section role="alert" className="flex flex-col items-start gap-4">
        <h1 className="text-hero font-semibold">Something went wrong</h1>
        <p>We couldn't load this study. Please try again.</p>
        <Button onClick={() => void refetch()}>Try again</Button>
      </section>
    )
  }

  const view = landingView(study)

  if (view === 'not_found' || !study) {
    return (
      <section aria-labelledby="not-found-title" className="flex flex-col items-start gap-4">
        <h1 id="not-found-title" className="text-hero font-semibold">
          We couldn't find that study
        </h1>
        <p>Check the link or QR code you were given. It may have been typed incorrectly, or the study may have been removed.</p>
        <BackToHome />
      </section>
    )
  }

  if (view === 'recruiting') {
    return (
      <article aria-labelledby="study-title" className="flex flex-col gap-6">
        <StudyHeader study={study} />
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-4 md:col-span-2">
            <Description study={study} />
            {study.eligibility_criteria && (
              <InfoPanel title="What taking part means">{study.eligibility_criteria}</InfoPanel>
            )}
          </div>
          <aside aria-label="Join this study" className="flex flex-col gap-4">
            <JoinCard code={code} study={study} />
            <Contact study={study} />
          </aside>
        </div>
      </article>
    )
  }

  // full (C2, rule R-R2) or closed
  const closedOn = study.recruitment_closed_at ? ` on ${formatDate(study.recruitment_closed_at)}` : ''
  const notAccepting =
    view === 'full'
      ? {
          title: 'This study is full',
          text: `It reached its target number of participants${closedOn}, so it isn't taking new sign-ups.`,
        }
      : {
          title: 'This study is no longer accepting participants',
          text: `Recruitment for this study closed${closedOn}.`,
        }

  return (
    <article aria-labelledby="study-title" className="flex flex-col gap-6">
      <StudyHeader study={study} />
      <div className="flex flex-col gap-4 md:w-2/3">
        <Description study={study} />
        <NotAcceptingPanel {...notAccepting} study={study} />
        <BackToHome />
      </div>
    </article>
  )
}
