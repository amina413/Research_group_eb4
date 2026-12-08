/**
 * Admin overview — /admin (E1 all studies, E3 approve on any study, E4 rewards
 * to hand over across studies).
 */
import { Link } from 'react-router-dom'
import { ROUTES } from '@contract/routes'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatTile } from '@/components/shared/StatTile'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ApplicantsTable } from '@/features/enrolments/ApplicantsTable'
import { usePendingApplicants } from '@/features/enrolments/useReview'
import { ClaimsTable } from '@/features/rewards/ClaimsTable'
import { useRewardClaims } from '@/features/rewards/useRewards'
import { useAllStudies } from '@/features/studies/useStudies'
import { formatDate } from '@/lib/format'

function AllStudies() {
  const { data, isPending, isError, refetch } = useAllStudies()
  return (
    <section aria-labelledby="studies-title" className="flex flex-col gap-4">
      <h2 id="studies-title" className="text-section font-semibold">
        All studies
      </h2>
      {isPending && <Loading label="Loading studies…" />}
      {isError && <LoadError message="We couldn't load the studies." onRetry={() => void refetch()} />}
      {data && data.length === 0 && <p className="text-muted-foreground">No studies yet.</p>}
      {data && data.length > 0 && (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Study</TableHead>
                  <TableHead>Researcher</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Recruited</TableHead>
                  <TableHead>Runs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map(({ study, researcher_name }) => (
                  <TableRow key={study.id}>
                    <TableCell className="font-semibold whitespace-normal">{study.title}</TableCell>
                    <TableCell>{researcher_name}</TableCell>
                    <TableCell>
                      <StatusBadge status={study.status} />
                    </TableCell>
                    <TableCell>
                      {study.approved_count} / {study.target_participants}
                    </TableCell>
                    <TableCell>{study.start_date ? `${formatDate(study.start_date)} – ${formatDate(study.end_date)}` : 'Dates not set'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

export default function AdminOverviewPage() {
  const studies = useAllStudies()
  const pending = usePendingApplicants()
  const claims = useRewardClaims(null)

  const live = studies.data?.filter(({ study }) => ['recruiting', 'full', 'active'].includes(study.status)).length
  const waiting = claims.data?.filter((c) => c.claim.status === 'unlocked')

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-hero font-semibold">Admin overview</h1>
        <Button asChild variant="outline">
          <Link to={ROUTES.adminUsers}>Manage users</Link>
        </Button>
      </header>

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Live studies" value={live ?? '–'} />
        <StatTile label="Applicants waiting" value={pending.data?.length ?? '–'} />
        <StatTile label="Rewards waiting" value={waiting?.length ?? '–'} />
      </section>

      <section aria-labelledby="pending-title" className="flex flex-col gap-4">
        <h2 id="pending-title" className="text-section font-semibold">
          Applicants waiting for review
        </h2>
        {pending.isPending && <Loading label="Loading applicants…" />}
        {pending.isError && <LoadError message="We couldn't load the applicants." onRetry={() => void pending.refetch()} />}
        {pending.data && pending.data.length === 0 && <p className="text-muted-foreground">No one is waiting for review.</p>}
        {pending.data && pending.data.length > 0 && (
          <Card className="py-0">
            <CardContent className="px-0">
              <ApplicantsTable applicants={pending.data} showStudy />
            </CardContent>
          </Card>
        )}
      </section>

      <AllStudies />

      <section aria-labelledby="claims-title" className="flex flex-col gap-4">
        <h2 id="claims-title" className="text-section font-semibold">
          Rewards to hand over
        </h2>
        {claims.isPending && <Loading label="Loading rewards…" />}
        {claims.isError && <LoadError message="We couldn't load the rewards." onRetry={() => void claims.refetch()} />}
        {waiting && waiting.length === 0 && <p className="text-muted-foreground">No rewards are waiting to be handed over.</p>}
        {waiting && waiting.length > 0 && (
          <Card className="py-0">
            <CardContent className="px-0">
              <ClaimsTable claims={waiting} showStudy />
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  )
}
