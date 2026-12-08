/**
 * Shared frame for /researcher/studies/:studyId/* pages: loads the study,
 * shows its title, status and a sub-navigation, then the page content.
 */
import { Link, NavLink, useParams } from 'react-router-dom'
import type { StudyRow } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { cn } from '@/lib/utils'
import { SetupNav, SetupSteps, type SetupStep } from './SetupSteps'
import { useStudy } from './useStudies'

function StudyNav({ studyId }: { studyId: string }) {
  const links = [
    { label: 'Overview', to: ROUTES.researcherStudy(studyId) },
    { label: 'Tasks', to: ROUTES.researcherStudyTasks(studyId) },
    { label: 'Participants', to: ROUTES.researcherStudyParticipants(studyId) },
    { label: 'Rewards', to: ROUTES.researcherStudyRewards(studyId) },
  ]
  return (
    <nav aria-label="Study sections" className="overflow-x-auto border-b border-border">
      <ul className="flex gap-1">
        {links.map((l) => (
          <li key={l.label}>
            <NavLink
              to={l.to}
              end
              className={({ isActive }) =>
                cn(
                  'inline-flex h-button items-center border-b-2 px-4 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
                )
              }
            >
              {l.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

interface StudyLayoutProps {
  /** Small label above the title, e.g. "Participants". */
  section: string
  /** Buttons shown next to the title. */
  actions?: (study: StudyRow) => React.ReactNode
  /** This page's step in the set-up flow; drafts then show the steps instead of the tabs. */
  setupStep?: SetupStep
  children: (study: StudyRow) => React.ReactNode
}

export function StudyLayout({ section, actions, setupStep, children }: StudyLayoutProps) {
  const { studyId = '' } = useParams()
  const { data: profile } = useCurrentProfile()
  const { data: study, isPending, isError, refetch } = useStudy(studyId)

  if (isPending) return <Loading label="Loading study…" />
  if (isError) return <LoadError message="We couldn't load this study." onRetry={() => void refetch()} />

  // Not found, or not this researcher's study (R-X3: the backend hides it too).
  if (!study || study.researcher_id !== profile?.id) {
    return (
      <section aria-labelledby="study-missing" className="flex flex-col items-start gap-4">
        <h1 id="study-missing" className="text-hero font-semibold">
          Study not found
        </h1>
        <p>This study doesn't exist or isn't one of yours.</p>
        <Button asChild variant="outline">
          <Link to={ROUTES.researcher}>Back to my studies</Link>
        </Button>
      </section>
    )
  }

  const settingUp = study.status === 'draft' && setupStep !== undefined

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link to={ROUTES.researcher} className="w-fit rounded-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
          ← My studies
        </Link>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="font-semibold text-muted-foreground">{section}</p>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-hero font-semibold">{study.title}</h1>
              <StatusBadge status={study.status} />
            </div>
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions(study)}</div>}
        </header>
        {settingUp ? <SetupSteps studyId={study.id} current={setupStep} /> : <StudyNav studyId={study.id} />}
      </div>
      {children(study)}
      {settingUp && setupStep < 4 && <SetupNav studyId={study.id} current={setupStep} />}
    </div>
  )
}
