/**
 * Tasks — /researcher/studies/:studyId/tasks (B5, B6, C6 quotas). Lists the
 * onboarding questionnaire, its quotas and every task, and opens the task
 * builder. Step 2 of the set-up flow (Figma 262-1423, 262-1573).
 */
import { useState } from 'react'
import type { StudyRow, TaskRow } from '@contract/database.types'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { QuotaEditor } from '@/features/studies/Quotas'
import { StudyLayout } from '@/features/studies/StudyLayout'
import { useStudyStats } from '@/features/studies/useStudies'
import { FREQUENCIES, TASK_TYPES } from '@/features/tasks/taskForm'
import { TaskEditor } from '@/features/tasks/TaskEditor'
import { useSaveTask, useStudyTasks } from '@/features/tasks/useTasks'
import { formatDate } from '@/lib/format'
import type { TaskWithQuestions } from '@/services/types'

function typeLabel(task: TaskRow): string {
  if (task.task_type === 'onboarding') return 'Onboarding questionnaire'
  return TASK_TYPES.find((t) => t.value === task.task_type)?.label ?? task.task_type
}

function TaskSummary({ entry, onEdit }: { entry: TaskWithQuestions; onEdit: () => void }) {
  const { task, questions } = entry
  const frequency = FREQUENCIES.find((f) => f.value === task.frequency)?.label
  const window = task.opens_at || task.closes_at ? `${formatDate(task.opens_at)} – ${formatDate(task.closes_at)}` : null
  return (
    <Card>
      <CardContent className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-helper font-medium text-muted-foreground">{typeLabel(task)}</p>
          <h3 className="text-subsection font-semibold">{task.title}</h3>
          <p className="text-muted-foreground">
            {questions.length} {questions.length === 1 ? 'question' : 'questions'}
            {task.task_type !== 'onboarding' && ` · ${frequency}`}
            {window && ` · ${window}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {task.task_type !== 'onboarding' && (
              <StatusBadge status={task.counts_towards_progress ? 'approved' : 'draft'}>
                {task.counts_towards_progress ? 'Counts towards progress' : "Doesn't count"}
              </StatusBadge>
            )}
            {!task.is_active && <StatusBadge status="archived">Inactive</StatusBadge>}
          </div>
        </div>
        <Button variant="outline" onClick={onEdit} aria-label={`Edit ${task.title}`}>
          Edit
        </Button>
      </CardContent>
    </Card>
  )
}

function Tasks({ study }: { study: StudyRow }) {
  const { data, isPending, isError, refetch } = useStudyTasks(study.id)
  const save = useSaveTask(study.id)
  const stats = useStudyStats(study.id)
  const [editing, setEditing] = useState<TaskWithQuestions | 'new' | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  if (isPending) return <Loading label="Loading tasks…" />
  if (isError) return <LoadError message="We couldn't load the tasks." onRetry={() => void refetch()} />

  if (editing) {
    const entry = editing === 'new' ? null : editing
    return (
      <TaskEditor
        key={entry?.task.id ?? 'new'}
        entry={entry}
        isPublished={study.status !== 'draft'}
        isPending={save.isPending}
        error={save.isError}
        onCancel={() => {
          save.reset()
          setEditing(null)
        }}
        onSave={(input) =>
          save.mutate(
            { taskId: entry?.task.id ?? null, input },
            {
              onSuccess: (result) => {
                setSaved(`Saved "${result.task.title}".`)
                setEditing(null)
              },
            },
          )
        }
      />
    )
  }

  const onboarding = data.filter((t) => t.task.task_type === 'onboarding')
  const others = data.filter((t) => t.task.task_type !== 'onboarding')

  return (
    <div className="flex flex-col gap-8">
      {saved && (
        <Alert variant="success">
          <AlertDescription>{saved}</AlertDescription>
        </Alert>
      )}
      <section aria-labelledby="onboarding-title" className="flex flex-col gap-4">
        <h2 id="onboarding-title" className="text-section font-semibold">
          Onboarding questionnaire
        </h2>
        <p className="text-muted-foreground">Everyone answers this when they apply, so you can check they can take part.</p>
        {onboarding.map((entry) => (
          <TaskSummary key={entry.task.id} entry={entry} onEdit={() => setEditing(entry)} />
        ))}
      </section>

      <section aria-labelledby="quotas-title" className="flex flex-col gap-4">
        <h2 id="quotas-title" className="text-section font-semibold">
          Quotas
        </h2>
        <Card>
          <CardContent>
            {stats.data ? (
              <QuotaEditor studyId={study.id} quotas={stats.data.quotas} questions={onboarding.flatMap((e) => e.questions)} maxParticipants={study.target_participants} />
            ) : stats.isError ? (
              <LoadError message="We couldn't load the quotas." onRetry={() => void stats.refetch()} />
            ) : (
              <Loading label="Loading quotas…" />
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="tasks-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="tasks-title" className="text-section font-semibold">
            Tasks and surveys
          </h2>
          <Button
            onClick={() => {
              setSaved(null)
              setEditing('new')
            }}
          >
            Add a task
          </Button>
        </div>
        {others.length === 0 ? (
          <p className="text-muted-foreground">No tasks yet. Add a daily check-in or a survey for participants to complete.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {others.map((entry) => (
              <li key={entry.task.id}>
                <TaskSummary
                  entry={entry}
                  onEdit={() => {
                    setSaved(null)
                    setEditing(entry)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function StudyTasksPage() {
  return <StudyLayout section="Tasks" setupStep={2}>{(study) => <Tasks study={study} />}</StudyLayout>
}
