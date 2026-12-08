/**
 * Step-by-step study set-up (Figma "Set up a study" 239-850, "Set up your study
 * questions" 262-1423, "Set up your study eligibility" 262-1573, "Publish your
 * study" 255-800). Each step is an existing contract route; drafts show this
 * bar instead of the study tabs, plus Back / Next links.
 */
import { Link } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { Button } from '@/components/ui/button'
import { useStudyRewards } from '@/features/rewards/useRewards'
import { useStudyTasks } from '@/features/tasks/useTasks'
import { cn } from '@/lib/utils'

export type SetupStep = 1 | 2 | 3 | 4

/** Router state that opens the "Edit details" dialog on the overview (step 1 once the draft exists). */
export interface EditDetailsState {
  editDetails?: boolean
}

interface StepDef {
  step: SetupStep
  label: string
  to: (studyId: string) => string
  state?: EditDetailsState
}

const SETUP_STEPS: StepDef[] = [
  { step: 1, label: 'Study details', to: ROUTES.researcherStudy, state: { editDetails: true } },
  { step: 2, label: 'Questions and eligibility', to: ROUTES.researcherStudyTasks },
  { step: 3, label: 'Rewards', to: ROUTES.researcherStudyRewards },
  { step: 4, label: 'Review and publish', to: ROUTES.researcherStudy },
]

/** Which steps are finished, from what the draft already has. */
function useDoneSteps(studyId: string | undefined): Set<SetupStep> {
  const tasks = useStudyTasks(studyId ?? '')
  const rewards = useStudyRewards(studyId)
  const done = new Set<SetupStep>()
  if (!studyId) return done
  done.add(1)
  if (tasks.data?.some((t) => t.task.task_type !== 'onboarding')) done.add(2)
  if (rewards.data && rewards.data.length > 0) done.add(3)
  return done
}

/** Without `studyId` (the new-study page) only step 1 is available. */
export function SetupSteps({ studyId, current }: { studyId?: string; current: SetupStep }) {
  const done = useDoneSteps(studyId)
  return (
    <nav aria-label="Study set-up steps">
      <ol className="grid gap-2 sm:grid-cols-4">
        {SETUP_STEPS.map((s) => {
          const isCurrent = s.step === current
          const isDone = done.has(s.step) && !isCurrent
          const body = (
            <>
              <span
                aria-hidden
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-helper font-semibold',
                  isCurrent || isDone ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                )}
              >
                {isDone ? '✓' : s.step}
              </span>
              <span className="flex flex-col">
                <span className="text-helper text-muted-foreground">Step {s.step}</span>
                <span className="font-semibold">{s.label}</span>
              </span>
              {isDone && <span className="sr-only">(done)</span>}
            </>
          )
          const className = cn(
            'flex h-full items-center gap-3 rounded-md border-b-4 bg-card px-3 py-2',
            isCurrent ? 'border-primary' : 'border-secondary',
          )
          return (
            <li key={s.step}>
              {studyId && !isCurrent ? (
                <Link to={s.to(studyId)} state={s.state} className={cn(className, 'outline-none hover:bg-secondary/50 focus-visible:ring-3 focus-visible:ring-ring/50')}>
                  {body}
                </Link>
              ) : (
                <div className={cn(className, !studyId && !isCurrent && 'opacity-60')} aria-current={isCurrent ? 'step' : undefined}>
                  {body}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Back / Next at the foot of a draft's set-up page. */
export function SetupNav({ studyId, current }: { studyId: string; current: SetupStep }) {
  const prev = SETUP_STEPS.find((s) => s.step === current - 1)
  const next = SETUP_STEPS.find((s) => s.step === current + 1)
  return (
    <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-6">
      {prev ? (
        <Button asChild variant="outline">
          <Link to={prev.to(studyId)} state={prev.state}>
            Back: {prev.label}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      {next && (
        <Button asChild>
          <Link to={next.to(studyId)}>Next: {next.label}</Link>
        </Button>
      )}
    </div>
  )
}
