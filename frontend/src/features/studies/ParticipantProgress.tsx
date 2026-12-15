/**
 * Participant progress on the study dashboard (Figma "Study-dashboard" 262-1233):
 * one row per approved participant with completion and earnings from
 * get_participation_summary, shown as returned (R-P5), including what is
 * still owed to each participant (`owed_pence`).
 */
import { useQueries } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { ParticipationSummary } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useStudyApplicants } from '@/features/enrolments/useReview'
import { progressQueryKey } from '@/features/progress/useParticipation'
import { applicantLabel, formatPence } from '@/lib/format'
import { services } from '@/services'

function ProgressStatus({ completed, summary }: { completed: boolean; summary: ParticipationSummary | undefined }) {
  if (completed) return <StatusBadge status="completed" />
  if (!summary) return null
  return summary.is_behind_schedule ? (
    <StatusBadge status="pending">Falling behind</StatusBadge>
  ) : (
    <StatusBadge status="approved">On track</StatusBadge>
  )
}

export function ParticipantProgress({ studyId }: { studyId: string }) {
  const applicants = useStudyApplicants(studyId)
  const taking = (applicants.data ?? []).filter((a) => a.enrolment.status === 'approved' || a.enrolment.status === 'completed')
  const summaries = useQueries({
    queries: taking.map((a) => ({
      queryKey: [...progressQueryKey, 'summary', a.enrolment.id],
      queryFn: () => services.getParticipationSummary(a.enrolment.id),
    })),
  })

  if (applicants.isPending) return <Loading label="Loading participants…" />
  if (applicants.isError) return <LoadError message="We couldn't load the participants." onRetry={() => void applicants.refetch()} />
  if (taking.length === 0) return <p className="text-muted-foreground">No approved participants yet.</p>

  return (
    <div className="flex flex-col gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Participant</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Completion</TableHead>
            <TableHead>Earned</TableHead>
            <TableHead>Owed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {taking.map((a, i) => {
            const summary = summaries[i]?.data
            const failed = summaries[i]?.isError
            return (
              <TableRow key={a.enrolment.id}>
                <TableCell className="font-semibold">{applicantLabel(a.enrolment.id)}</TableCell>
                <TableCell>
                  <ProgressStatus completed={a.enrolment.status === 'completed'} summary={summary} />
                </TableCell>
                <TableCell>
                  {summary ? (
                    <>
                      {summary.completion_percent}%{' '}
                      <span className="text-muted-foreground">
                        ({summary.completed_count} of {summary.total_count})
                      </span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">{failed ? 'Not available' : '…'}</span>
                  )}
                </TableCell>
                <TableCell>{summary ? formatPence(summary.earned_pence) : <span className="text-muted-foreground">{failed ? 'Not available' : '…'}</span>}</TableCell>
                <TableCell>
                  {summary ? (
                    summary.owed_pence > 0 ? (
                      <span className="font-semibold">{formatPence(summary.owed_pence)}</span>
                    ) : (
                      <span className="text-muted-foreground">Nothing owed</span>
                    )
                  ) : (
                    <span className="text-muted-foreground">{failed ? 'Not available' : '…'}</span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <Button asChild variant="outline" className="w-fit">
        <Link to={ROUTES.researcherStudyParticipants(studyId)}>Export CSV and review applicants</Link>
      </Button>
    </div>
  )
}
