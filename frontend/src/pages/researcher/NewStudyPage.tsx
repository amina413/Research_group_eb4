/**
 * Set up a study — /researcher/studies/new (B1). Figma 239-850 / 250-399.
 * Saves a draft; publishing (B2) happens on the study overview once the
 * tasks and rewards are ready.
 */
import { Link, useNavigate } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { StudyForm } from '@/features/studies/StudyForm'
import { useCreateStudy } from '@/features/studies/useStudies'

export default function NewStudyPage() {
  const navigate = useNavigate()
  const create = useCreateStudy()

  return (
    <section aria-labelledby="new-study-title" className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link to={ROUTES.researcher} className="w-fit font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
          ← My studies
        </Link>
        <h1 id="new-study-title" className="text-hero font-semibold">
          Set up a study
        </h1>
        <p className="text-muted-foreground">
          Your study is saved as a draft. Next you'll add tasks and rewards, then publish it to get a QR code.
        </p>
      </header>

      <Card>
        <CardContent>
          <StudyForm
            submitLabel="Save draft"
            pendingLabel="Saving…"
            isPending={create.isPending}
            onCancel={() => void navigate(ROUTES.researcher)}
            onSubmit={(input) =>
              create.mutate(input, { onSuccess: (study) => void navigate(ROUTES.researcherStudy(study.id)) })
            }
            error={
              create.isError && (
                <Alert variant="destructive">
                  <AlertDescription>We couldn't save your study. Please try again.</AlertDescription>
                </Alert>
              )
            }
          />
        </CardContent>
      </Card>
    </section>
  )
}
