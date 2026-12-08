/**
 * My studies — /researcher (B1). Figma "Researcher home" 238-632 (populated),
 * 239-787 (not populated) and "All studies list" tabs 252-563 / 255-800.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { StudyRow, StudyStatus } from '@contract/database.types'
import { ROUTES } from '@contract/routes'
import { EmptyState } from '@/components/shared/EmptyState'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { StatTile } from '@/components/shared/StatTile'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { useMyStudies, useStudiesStats } from '@/features/studies/useStudies'
import { formatDate, formatPence } from '@/lib/format'

const FILTERS = {
  all: { label: 'All', statuses: null },
  live: { label: 'Active', statuses: ['recruiting', 'full', 'active'] },
  draft: { label: 'Draft', statuses: ['draft'] },
  closed: { label: 'Closed', statuses: ['completed', 'archived'] },
} satisfies Record<string, { label: string; statuses: StudyStatus[] | null }>

type Filter = keyof typeof FILTERS

/** Rewards reached but not yet handed over (from get_study_stats), linking to the Rewards tab. */
function OwedCell({ study, stats }: { study: StudyRow; stats: ReturnType<typeof useStudiesStats>[string] | undefined }) {
  if (study.status === 'draft') return <span className="text-muted-foreground">—</span>
  if (!stats?.data) return <span className="text-muted-foreground">{stats?.isError ? 'Not available' : '…'}</span>
  const { rewards_owed_count: count, rewards_owed_pence: pence } = stats.data
  if (count === 0) return <span>Nothing owed</span>
  return (
    <Link to={ROUTES.researcherStudyRewards(study.id)} className="text-primary underline-offset-4 hover:underline">
      {formatPence(pence)} <span className="text-muted-foreground">({count} {count === 1 ? 'reward' : 'rewards'})</span>
    </Link>
  )
}

function StudiesTable({ studies }: { studies: StudyRow[] }) {
  const stats = useStudiesStats(studies.filter((s) => s.status !== 'draft').map((s) => s.id))
  return (
    <Card className="py-0">
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Study</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Recruited</TableHead>
              <TableHead>Runs</TableHead>
              <TableHead>Owed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {studies.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-semibold whitespace-normal">
                  <Link to={ROUTES.researcherStudy(s.id)} className="text-primary underline-offset-4 hover:underline">
                    {s.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={s.status} />
                </TableCell>
                <TableCell>
                  {s.approved_count} / {s.target_participants}
                </TableCell>
                <TableCell>
                  {s.start_date ? `${formatDate(s.start_date)} – ${formatDate(s.end_date)}` : 'Dates not set'}
                </TableCell>
                <TableCell>
                  <OwedCell study={s} stats={stats[s.id]} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

export default function ResearcherStudiesPage() {
  const { data: studies, isPending, isError, refetch } = useMyStudies()
  const [filter, setFilter] = useState<Filter>('all')
  const { data: profile } = useCurrentProfile()

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        {profile && <p className="font-semibold text-muted-foreground">Welcome back, {profile.full_name}</p>}
        <h1 className="text-hero font-semibold">My studies</h1>
      </div>
      <Button asChild>
        <Link to={ROUTES.researcherNewStudy}>Set up a study</Link>
      </Button>
    </header>
  )

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Loading label="Loading your studies…" />
      </div>
    )
  }
  if (isError) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <LoadError message="We couldn't load your studies." onRetry={() => void refetch()} />
      </div>
    )
  }

  const statuses = FILTERS[filter].statuses as StudyStatus[] | null
  const shown = statuses ? studies.filter((s) => statuses.includes(s.status)) : studies
  const live = studies.filter((s) => s.status === 'recruiting' || s.status === 'full' || s.status === 'active')

  return (
    <div className="flex flex-col gap-6">
      {header}

      {studies.length === 0 ? (
        <EmptyState message="You haven't created any studies yet.">
          <Button asChild>
            <Link to={ROUTES.researcherNewStudy}>Set up your first study</Link>
          </Button>
        </EmptyState>
      ) : (
        <>
          <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
            <StatTile label="Active studies" value={live.length} />
            <StatTile label="Participants recruited" value={live.reduce((n, s) => n + s.approved_count, 0)} />
            <StatTile label="Drafts" value={studies.filter((s) => s.status === 'draft').length} />
          </section>

          <section aria-labelledby="all-studies" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 id="all-studies" className="text-section font-semibold">
                All studies
              </h2>
              <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="max-w-full overflow-x-auto">
                <TabsList aria-label="Filter studies">
                  {Object.entries(FILTERS).map(([key, f]) => (
                    <TabsTrigger key={key} value={key}>
                      {f.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            {shown.length === 0 ? <p className="text-muted-foreground">No studies in this list.</p> : <StudiesTable studies={shown} />}
          </section>
        </>
      )}
    </div>
  )
}
