import { cn } from '@/lib/utils'

/** Status badges from the design system (06 §2): green tint for live, warm tint for waiting or finished. */
const STYLES = {
  recruiting: 'bg-secondary text-secondary-foreground',
  active: 'bg-secondary text-secondary-foreground',
  completed: 'bg-warning text-warning-foreground',
  pending: 'bg-warning text-warning-foreground',
} as const

const LABELS: Record<keyof typeof STYLES, string> = {
  recruiting: 'Recruiting',
  active: 'Active',
  completed: 'Completed',
  pending: 'Pending',
}

interface StatusBadgeProps {
  status: keyof typeof STYLES
  /** Overrides the default label, e.g. "Pending approval". */
  children?: React.ReactNode
  className?: string
}

export function StatusBadge({ status, children, className }: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex items-center rounded-sm px-2 py-1 text-helper font-medium', STYLES[status], className)}>
      {children ?? LABELS[status]}
    </span>
  )
}
