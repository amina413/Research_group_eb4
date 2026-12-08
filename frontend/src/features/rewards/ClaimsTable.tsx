/**
 * Unlocked rewards waiting to be handed over, and issued ones (E4, R-P4).
 * "Mark issued" asks for confirmation. Applicants are shown by enrolment id (R-X8).
 */
import { useState } from 'react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { applicantLabel, formatDate, formatPence } from '@/lib/format'
import type { RewardClaimView } from '@/services/types'
import { useMarkRewardIssued } from './useRewards'

export function ClaimsTable({ claims, showStudy = false }: { claims: RewardClaimView[]; showStudy?: boolean }) {
  const [confirming, setConfirming] = useState<RewardClaimView | null>(null)
  const markIssued = useMarkRewardIssued()

  function close() {
    markIssued.reset()
    setConfirming(null)
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Participant</TableHead>
            {showStudy && <TableHead>Study</TableHead>}
            <TableHead>Milestone</TableHead>
            <TableHead>Reward</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Unlocked</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {claims.map((c) => {
            const label = applicantLabel(c.claim.enrolment_id)
            return (
              <TableRow key={c.claim.id}>
                <TableCell className="font-semibold">{label}</TableCell>
                {showStudy && <TableCell className="whitespace-normal">{c.study_title}</TableCell>}
                <TableCell>{c.reward.completion_percent}%</TableCell>
                <TableCell className="whitespace-normal">{c.reward.title}</TableCell>
                <TableCell>{c.reward.amount_pence != null ? formatPence(c.reward.amount_pence) : '—'}</TableCell>
                <TableCell>{formatDate(c.claim.unlocked_at)}</TableCell>
                <TableCell>
                  <StatusBadge status={c.claim.status} />
                </TableCell>
                <TableCell>
                  {c.claim.status === 'unlocked' && (
                    <Button size="sm" aria-label={`Mark ${c.reward.title} for ${label} as issued`} onClick={() => setConfirming(c)}>
                      Mark issued
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <Dialog open={confirming !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark reward as issued?</DialogTitle>
            <DialogDescription>
              {confirming &&
                `Confirm you've handed over "${confirming.reward.title}" to participant ${applicantLabel(confirming.claim.enrolment_id)}. This can't be undone.`}
            </DialogDescription>
          </DialogHeader>
          {markIssued.isError && (
            <Alert variant="destructive">
              <AlertDescription>We couldn't update the reward. Please try again.</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button disabled={markIssued.isPending} onClick={() => confirming && markIssued.mutate(confirming.claim.id, { onSuccess: close })}>
              {markIssued.isPending ? 'Saving…' : 'Mark issued'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
