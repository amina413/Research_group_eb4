/**
 * Complete a task — /participant/tasks/:taskId (D2). Figma "Daily check-in"
 * 227-239, error 235-551, "Check-in successful" 227-336 and "already
 * submitted" 235-425. One response per task per period (contract §2.7).
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { Link, useParams } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { ErrorSummary } from '@/components/shared/ErrorSummary'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { buildAnswersSchema, emptyAnswers, toAnswers, type AnswerValues } from '@/features/enrolments/answersSchema'
import { QuestionField } from '@/features/enrolments/QuestionField'
import { useParticipantTask, useSubmitTaskResponse } from '@/features/progress/useParticipation'
import { formatDate } from '@/lib/format'
import { TaskError } from '@/lib/errors'
import type { ParticipantTask } from '@/services/types'

function ResultCard({ badge, title, children }: { badge: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <Card className="md:w-2/3">
      <CardContent className="flex flex-col items-start gap-4">
        {badge}
        <h2 className="text-subsection font-semibold">{title}</h2>
        {children}
        <Button asChild>
          <Link to={ROUTES.participant}>Back to my dashboard</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

function SubmittedCard() {
  return (
    <ResultCard badge={<StatusBadge status="approved">Submitted</StatusBadge>} title="Check-in successful">
      <p className="text-muted-foreground">Thanks! Your progress on the dashboard is up to date.</p>
    </ResultCard>
  )
}

function TaskForm({ data, dueDate, onDone }: { data: ParticipantTask; dueDate: string; onDone: () => void }) {
  const submit = useSubmitTaskResponse()
  const [schema] = useState(() => buildAnswersSchema(data.questions))
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitted },
  } = useForm<AnswerValues>({
    resolver: zodResolver(schema) as unknown as Resolver<AnswerValues>,
    defaultValues: emptyAnswers(data.questions),
  })

  if (submit.error instanceof TaskError && submit.error.code === 'already_submitted') {
    return <ResultCard badge={<StatusBadge status="completed">Already done</StatusBadge>} title="You've already submitted this" />
  }

  const messages = data.questions.flatMap((q) => {
    const message = errors[q.id]?.message
    return message ? [`${q.prompt}: ${message}`] : []
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await submit.mutateAsync({ task_id: data.task.id, enrolment_id: data.enrolment_id, due_date: dueDate, answers: toAnswers(data.questions, values) })
      onDone()
    } catch {
      // Shown below.
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {isSubmitted && <ErrorSummary errors={messages} />}
      {data.questions.map((q) => (
        <QuestionField key={q.id} question={q} control={control} error={errors[q.id]?.message} />
      ))}
      {submit.isError && !(submit.error instanceof TaskError && submit.error.code === 'already_submitted') && (
        <Alert variant="destructive">
          <AlertDescription>
            {submit.error instanceof TaskError && submit.error.code === 'not_open'
              ? 'This task has closed. Check your dashboard for what is due now.'
              : "We couldn't save your answers. Please try again."}
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap justify-between gap-2">
        <Button asChild variant="outline">
          <Link to={ROUTES.participant}>Back</Link>
        </Button>
        <Button type="submit" disabled={submit.isPending}>
          {submit.isPending ? 'Submitting…' : 'Submit'}
        </Button>
      </div>
    </form>
  )
}

export default function ParticipantTaskPage() {
  const { taskId = '' } = useParams()
  const { data, isPending, isError, refetch } = useParticipantTask(taskId)
  // Kept here: after submitting, the refetched task reports "already submitted".
  const [submittedFor, setSubmittedFor] = useState<string | null>(null)

  if (isPending) return <Loading label="Loading task…" />
  if (isError) return <LoadError message="We couldn't load this task." onRetry={() => void refetch()} />

  if (!data) {
    return (
      <section aria-labelledby="task-missing" className="flex flex-col items-start gap-4">
        <h1 id="task-missing" className="text-hero font-semibold">
          We couldn't find that task
        </h1>
        <p>It may have been removed, or it belongs to a study you're not in.</p>
        <Button asChild variant="outline">
          <Link to={ROUTES.participant}>Back to my dashboard</Link>
        </Button>
      </section>
    )
  }

  return (
    <section aria-labelledby="task-title" className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="font-semibold text-muted-foreground">{data.due_date ? formatDate(data.due_date) : 'Task'}</p>
        <h1 id="task-title" className="text-hero font-semibold">
          {data.task.title}
        </h1>
        {data.task.description && <p>{data.task.description}</p>}
      </header>

      {submittedFor === `${data.task.id}-${data.due_date}` ? (
        <SubmittedCard />
      ) : data.due_date === null ? (
        <ResultCard badge={<StatusBadge status="locked">Not open</StatusBadge>} title="This task isn't open right now">
          <p className="text-muted-foreground">Your dashboard shows the tasks you can do today.</p>
        </ResultCard>
      ) : data.already_submitted ? (
        <ResultCard badge={<StatusBadge status="completed">Already done</StatusBadge>} title="You've already submitted this">
          <p className="text-muted-foreground">
            {data.task.frequency === 'daily' ? 'Come back tomorrow for the next check-in.' : 'Nothing more to do for this one right now.'}
          </p>
        </ResultCard>
      ) : (
        <TaskForm
          key={`${data.task.id}-${data.due_date}`}
          data={data}
          dueDate={data.due_date}
          onDone={() => setSubmittedFor(`${data.task.id}-${data.due_date}`)}
        />
      )}
    </section>
  )
}
