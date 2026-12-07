/**
 * Applicants with their onboarding answers, and Approve / Reject for pending
 * ones (C5; admin E3). Applicants are shown by a short enrolment id, not name
 * or email (R-X8). Rejecting asks for a reason of at least 10 characters.
 */
import { Fragment, useId, useState } from 'react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { FieldError } from '@/components/shared/FieldError'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { applicantLabel, formatDate } from '@/lib/format'
import { ReviewError } from '@/lib/errors'
import type { Applicant } from '@/services/types'
import { formatAnswer } from './formatAnswer'
import { useApproveEnrolment, useRejectEnrolment } from './useReview'

export const MIN_REJECTION_REASON = 10

function reviewErrorMessage(error: unknown): string {
  if (error instanceof ReviewError && error.code === 'study_not_recruiting') {
    return "This study isn't recruiting (it may be full), so nobody else can be approved."
  }
  if (error instanceof ReviewError && error.code === 'already_reviewed') return 'Someone has already reviewed this applicant.'
  return 'Something went wrong. Please try again.'
}

function RejectDialog({ applicant, onClose }: { applicant: Applicant | null; onClose: () => void }) {
  const id = useId()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const reject = useRejectEnrolment()

  function close() {
    setReason('')
    setError(null)
    reject.reset()
    onClose()
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!applicant) return
    if (reason.trim().length < MIN_REJECTION_REASON) {
      setError(`Give a reason of at least ${MIN_REJECTION_REASON} characters. The applicant will see it.`)
      return
    }
    reject.mutate({ enrolmentId: applicant.enrolment.id, reason: reason.trim() }, { onSuccess: close })
  }

  return (
    <Dialog open={applicant !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Reject applicant {applicant && applicantLabel(applicant.enrolment.id)}?</DialogTitle>
            <DialogDescription>They'll get a notification with your reason.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>Reason</Label>
            <Textarea
              id={id}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
          </div>
          {reject.isError && (
            <Alert variant="destructive">
              <AlertDescription>{reviewErrorMessage(reject.error)}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={reject.isPending}>
              {reject.isPending ? 'Rejecting…' : 'Reject'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Answers({ applicant }: { applicant: Applicant }) {
  if (applicant.answers.length === 0) return <p className="text-muted-foreground">No onboarding answers.</p>
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,16rem)_1fr]">
      <dt className="font-semibold">Data-use consent</dt>
      <dd>{applicant.enrolment.consented_at ? `Agreed on ${formatDate(applicant.enrolment.consented_at)}` : 'Not recorded'}</dd>
      {applicant.answers.map(({ question, answer }) => (
        <Fragment key={question.id}>
          <dt className="font-semibold">{question.prompt}</dt>
          <dd>{formatAnswer(question, answer) || <span className="text-muted-foreground">No answer</span>}</dd>
        </Fragment>
      ))}
      {applicant.enrolment.rejection_reason && (
        <>
          <dt className="font-semibold">Rejection reason</dt>
          <dd>{applicant.enrolment.rejection_reason}</dd>
        </>
      )}
    </dl>
  )
}

interface ApplicantsTableProps {
  applicants: Applicant[]
  /** Show the study column (admin view across studies). */
  showStudy?: boolean
}

export function ApplicantsTable({ applicants, showStudy = false }: ApplicantsTableProps) {
  const [open, setOpen] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<Applicant | null>(null)
  const approve = useApproveEnrolment()
  const columns = showStudy ? 7 : 6

  return (
    <>
      {approve.isError && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{reviewErrorMessage(approve.error)}</AlertDescription>
        </Alert>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Applicant</TableHead>
            {showStudy && <TableHead>Study</TableHead>}
            <TableHead>Source</TableHead>
            <TableHead>Applied</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Answers</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {applicants.map((a) => {
            const label = applicantLabel(a.enrolment.id)
            const expanded = open === a.enrolment.id
            const detailsId = `answers-${a.enrolment.id}`
            const busy = approve.isPending && approve.variables === a.enrolment.id
            return (
              <Fragment key={a.enrolment.id}>
                <TableRow>
                  <TableCell className="font-semibold">{label}</TableCell>
                  {showStudy && <TableCell className="whitespace-normal">{a.study_title}</TableCell>}
                  <TableCell>{a.source_label ?? 'Unknown'}</TableCell>
                  <TableCell>{formatDate(a.enrolment.applied_at)}</TableCell>
                  <TableCell>
                    <StatusBadge status={a.enrolment.status} />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={expanded}
                      aria-controls={detailsId}
                      aria-label={`${expanded ? 'Hide' : 'View'} answers for ${label}`}
                      onClick={() => setOpen(expanded ? null : a.enrolment.id)}
                    >
                      {expanded ? 'Hide' : 'View'}
                    </Button>
                  </TableCell>
                  <TableCell>
                    {a.enrolment.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button size="sm" disabled={busy} aria-label={`Approve ${label}`} onClick={() => approve.mutate(a.enrolment.id)}>
                          {busy ? 'Approving…' : 'Approve'}
                        </Button>
                        <Button size="sm" variant="secondary" aria-label={`Reject ${label}`} onClick={() => setRejecting(a)}>
                          Reject
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
                {expanded && (
                  <TableRow id={detailsId} className="bg-muted hover:bg-muted">
                    <TableCell colSpan={columns} className="whitespace-normal">
                      <Answers applicant={a} />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            )
          })}
        </TableBody>
      </Table>
      <RejectDialog applicant={rejecting} onClose={() => setRejecting(null)} />
    </>
  )
}
