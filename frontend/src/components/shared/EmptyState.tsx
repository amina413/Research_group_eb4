import { Card, CardContent } from '@/components/ui/card'

interface EmptyStateProps {
  message: string
  /** Buttons / links shown under the message. */
  children?: React.ReactNode
}

/** Card with a message and actions, e.g. "You haven't created any studies yet." (06 §3). */
export function EmptyState({ message, children }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-4 text-center">
        <p className="text-subsection font-semibold">{message}</p>
        {children && <div className="flex flex-wrap justify-center gap-2">{children}</div>}
      </CardContent>
    </Card>
  )
}
