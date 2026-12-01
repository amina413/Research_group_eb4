/**
 * "Waiting for approval" — /participant/pending (C4, rule R-R5).
 * Figma "Eligibility results: pending" 69-1524. No study name yet: participants
 * can't read `studies` under R-X2 (see PR notes).
 */
import { Link } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'

export default function ParticipantPendingPage() {
  return (
    <section aria-labelledby="pending-title" className="flex flex-col gap-4">
      <h1 id="pending-title" className="text-hero font-semibold">
        Eligibility results
      </h1>
      <div className="flex flex-col items-start gap-4 rounded-md bg-card p-6 ring-1 ring-border md:w-1/2">
        <StatusBadge status="pending">Pending approval</StatusBadge>
        <h2 className="text-subsection font-semibold">Pending approval</h2>
        <p className="text-muted-foreground">We will email you once a researcher approves you.</p>
        <Button asChild>
          <Link to={ROUTES.home}>Back to home</Link>
        </Button>
      </div>
    </section>
  )
}
