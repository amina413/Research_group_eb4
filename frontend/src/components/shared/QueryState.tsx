import { Button } from '@/components/ui/button'

/** "Loading…" announced politely to screen readers. */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p role="status" aria-live="polite" className="text-muted-foreground">
      {label}
    </p>
  )
}

/** Error with a retry button. */
export function LoadError({ message = "We couldn't load this page.", onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <p className="font-semibold text-destructive">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
