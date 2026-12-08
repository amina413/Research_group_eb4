/**
 * Rewards — /researcher/studies/:studyId/rewards (B7 define milestones, E4
 * mark rewards issued). Figma "Set up a study" earnings table + "Rewards /
 * claims" gap note (06 §1).
 */
import { useState } from 'react'
import type { StudyRow } from '@contract/database.types'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { Card, CardContent } from '@/components/ui/card'
import { ClaimsTable } from '@/features/rewards/ClaimsTable'
import { RewardsEditor, RewardsSummary } from '@/features/rewards/RewardsEditor'
import { useRewardClaims, useSaveRewards, useStudyRewards } from '@/features/rewards/useRewards'
import { StudyLayout } from '@/features/studies/StudyLayout'

function Claims({ studyId }: { studyId: string }) {
  const { data, isPending, isError, refetch } = useRewardClaims(studyId)
  return (
    <section aria-labelledby="claims-title" className="flex flex-col gap-4">
      <h2 id="claims-title" className="text-section font-semibold">
        Rewards to hand over
      </h2>
      {isPending && <Loading label="Loading rewards…" />}
      {isError && <LoadError message="We couldn't load the rewards." onRetry={() => void refetch()} />}
      {data && data.length === 0 && <p className="text-muted-foreground">No participant has unlocked a reward yet.</p>}
      {data && data.length > 0 && (
        <>
          <p className="text-muted-foreground">
            {data.filter((c) => c.claim.status === 'unlocked').length} waiting · {data.filter((c) => c.claim.status === 'issued').length} issued
          </p>
          <Card className="py-0">
            <CardContent className="px-0">
              <ClaimsTable claims={data} />
            </CardContent>
          </Card>
        </>
      )}
    </section>
  )
}

function Rewards({ study }: { study: StudyRow }) {
  const rewards = useStudyRewards(study.id)
  const save = useSaveRewards(study.id)
  const [saved, setSaved] = useState(false)

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="milestones-title" className="flex flex-col gap-4">
        <h2 id="milestones-title" className="text-section font-semibold">
          Milestone rewards
        </h2>
        {rewards.isPending && <Loading label="Loading rewards…" />}
        {rewards.isError && <LoadError message="We couldn't load the rewards." onRetry={() => void rewards.refetch()} />}
        {rewards.data &&
          (study.status === 'draft' ? (
            <RewardsEditor
              study={study}
              rewards={rewards.data}
              isPending={save.isPending}
              error={save.isError}
              saved={saved && !save.isPending}
              onSave={(input) => {
                setSaved(false)
                save.mutate(input, { onSuccess: () => setSaved(true) })
              }}
            />
          ) : (
            <RewardsSummary study={study} rewards={rewards.data} />
          ))}
      </section>
      {study.status !== 'draft' && <Claims studyId={study.id} />}
    </div>
  )
}

export default function StudyRewardsPage() {
  return <StudyLayout section="Rewards" setupStep={3}>{(study) => <Rewards study={study} />}</StudyLayout>
}
