/**
 * D10 — leave a study (rule R-R10). A button that opens a confirm dialog,
 * because withdrawing can't be undone. Earnings are shown as
 * get_participation_summary returned them (R-P5).
 */
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { WithdrawError } from '@/lib/errors'
import { formatPence } from '@/lib/format'
import { useWithdrawEnrolment } from './useEnrolments'

interface WithdrawFromStudyProps {
  enrolmentId: string
  /** `pending`: the application is still waiting for review. */
  stage: 'pending' | 'approved'
  studyTitle?: string
  /** earned_pence from get_participation_summary, if loaded. */
  earnedPence?: number
  onWithdrawn?: () => void
}

export function WithdrawFromStudy({ enrolmentId, stage, studyTitle, earnedPence, onWithdrawn }: WithdrawFromStudyProps) {
  const [open, setOpen] = useState(false)
  const withdraw = useWithdrawEnrolment()
  const pending = stage === 'pending'
  const label = pending ? 'Withdraw application' : 'Withdraw from study'
  const study = studyTitle ?? 'this study'

  const close = () => {
    setOpen(false)
    withdraw.reset()
  }
  const confirm = () =>
    withdraw.mutate(enrolmentId, {
      onSuccess: () => {
        setOpen(false)
        onWithdrawn?.()
      },
    })

  return (
    <>
      <Button variant="outline" className="w-fit" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending ? 'Withdraw your application?' : `Withdraw from ${study}?`}</DialogTitle>
            <DialogDescription>
              {pending
                ? "The researcher won't review your application, and you can't apply to this study again."
                : "You won't get any more tasks or rewards, and you can't rejoin this study. The answers you've already given are kept."}
            </DialogDescription>
          </DialogHeader>
          {!pending && earnedPence !== undefined && earnedPence > 0 && (
            <p>You'll still receive the {formatPence(earnedPence)} you've earned so far.</p>
          )}
          {withdraw.isError && (
            <Alert variant="destructive">
              <AlertDescription>
                {withdraw.error instanceof WithdrawError ? "You've already left this study." : "We couldn't withdraw you. Please try again."}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              {pending ? 'Keep my application' : 'Stay in the study'}
            </Button>
            <Button variant="destructive" disabled={withdraw.isPending} onClick={confirm}>
              {withdraw.isPending ? 'Withdrawing…' : label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
