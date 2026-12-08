import type { EnrolmentStatus, RewardClaimStatus, StudyStatus } from '@contract/database.types'
import { cn } from '@/lib/utils'

/**
 * Status badges from the design system (06 §2): green tint for live or done,
 * warm tint for waiting or finished, red tint for rejected, outline for draft/locked.
 */
const LIVE = 'bg-secondary text-secondary-foreground'
const WARM = 'bg-warning text-warning-foreground'
const QUIET = 'bg-card text-muted-foreground ring-1 ring-border'
const BAD = 'bg-destructive-subtle text-destructive'

type BadgeStatus = StudyStatus | EnrolmentStatus | RewardClaimStatus

const STYLES: Record<BadgeStatus, string> = {
  draft: QUIET,
  recruiting: LIVE,
  full: WARM,
  active: LIVE,
  completed: WARM,
  archived: QUIET,
  pending: WARM,
  approved: LIVE,
  rejected: BAD,
  withdrawn: QUIET,
  locked: QUIET,
  unlocked: LIVE,
  issued: WARM,
}

const LABELS: Record<BadgeStatus, string> = {
  draft: 'Draft',
  recruiting: 'Recruiting',
  full: 'Full',
  active: 'Active',
  completed: 'Completed',
  archived: 'Archived',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  locked: 'Locked',
  unlocked: 'Unlocked',
  issued: 'Issued',
}

interface StatusBadgeProps {
  status: BadgeStatus
  /** Overrides the default label, e.g. "Pending approval". */
  children?: React.ReactNode
  className?: string
}

export function StatusBadge({ status, children, className }: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex items-center rounded-sm px-2 py-1 text-helper font-medium whitespace-nowrap', STYLES[status], className)}>
      {children ?? LABELS[status]}
    </span>
  )
}
