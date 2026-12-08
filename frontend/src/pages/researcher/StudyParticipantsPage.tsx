/**
 * Participants — /researcher/studies/:studyId/participants (C5 approve /
 * reject, C8 CSV export). Built from the "Approve / reject applicants" gap
 * note (06 §1). Applicants are shown by enrolment id (R-X8).
 */
import { useState } from 'react'
import type { EnrolmentStatus, StudyRow } from '@contract/database.types'
import { EmptyState } from '@/components/shared/EmptyState'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ApplicantsTable } from '@/features/enrolments/ApplicantsTable'
import { applicantsCsv, downloadCsv, responsesCsv } from '@/features/enrolments/exportCsv'
import { useFetchStudyResponses, useStudyApplicants } from '@/features/enrolments/useReview'
import { QuotaList } from '@/features/studies/Quotas'
import { StudyLayout } from '@/features/studies/StudyLayout'
import { useStudyStats } from '@/features/studies/useStudies'

const TABS: { value: EnrolmentStatus | 'all'; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
]

/** Read-only quota progress next to the review list (R-R9). */
function QuotaSummary({ studyId, maxParticipants }: { studyId: string; maxParticipants: number }) {
  const { data } = useStudyStats(studyId)
  if (!data || data.quotas.length === 0) return null
  return (
    <details className="rounded-md bg-card p-4 ring-1 ring-border">
      <summary className="cursor-pointer font-semibold">Quota progress</summary>
      <div className="mt-4">
        <QuotaList quotas={data.quotas} maxParticipants={maxParticipants} />
      </div>
    </details>
  )
}

const fileSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function Participants({ study }: { study: StudyRow }) {
  const { data: applicants, isPending, isError, refetch } = useStudyApplicants(study.id)
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('pending')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const fetchResponses = useFetchStudyResponses()

  if (isPending) return <Loading label="Loading participants…" />
  if (isError) return <LoadError message="We couldn't load the participants." onRetry={() => void refetch()} />

  const count = (s: EnrolmentStatus) => applicants.filter((a) => a.enrolment.status === s || (s === 'approved' && a.enrolment.status === 'completed')).length
  const shown = tab === 'all' ? applicants : applicants.filter((a) => a.enrolment.status === tab || (tab === 'approved' && a.enrolment.status === 'completed'))

  async function exportResponses() {
    setExporting(true)
    setExportError(false)
    try {
      const data = await fetchResponses(study.id)
      downloadCsv(`${fileSlug(study.title)}-responses.csv`, responsesCsv(data))
    } catch {
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="max-w-full overflow-x-auto">
          <TabsList aria-label="Filter participants">
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label} ({t.value === 'all' ? applicants.length : count(t.value)})
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={applicants.length === 0}
            onClick={() => downloadCsv(`${fileSlug(study.title)}-participants.csv`, applicantsCsv(applicants))}
          >
            Export participants (CSV)
          </Button>
          <Button variant="secondary" disabled={applicants.length === 0 || exporting} onClick={() => void exportResponses()}>
            {exporting ? 'Preparing…' : 'Export responses (CSV)'}
          </Button>
        </div>
      </div>

      {exportError && (
        <Alert variant="destructive">
          <AlertDescription>We couldn't export the responses. Please try again.</AlertDescription>
        </Alert>
      )}

      <p className="text-helper text-muted-foreground">
        {study.approved_count} of {study.target_participants} places filled. Recruitment closes automatically at the target.
      </p>

      <QuotaSummary studyId={study.id} maxParticipants={study.target_participants} />

      {applicants.length === 0 ? (
        <EmptyState message="Nobody has applied yet. Share the QR code from the overview to start recruiting." />
      ) : shown.length === 0 ? (
        <p className="text-muted-foreground">Nobody in this list.</p>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <ApplicantsTable applicants={shown} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function StudyParticipantsPage() {
  return <StudyLayout section="Participants">{(study) => <Participants study={study} />}</StudyLayout>
}
