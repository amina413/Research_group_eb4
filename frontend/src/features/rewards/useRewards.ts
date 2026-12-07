import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { studiesQueryKey } from '@/features/studies/useStudies'
import { services } from '@/services'
import type { RewardsInput } from '@/services/types'

export const rewardsQueryKey = ['rewards'] as const

/** B7, D5 — a study's milestone rewards. */
export function useStudyRewards(studyId: string | undefined) {
  return useQuery({
    queryKey: [...rewardsQueryKey, 'study', studyId],
    queryFn: () => services.listStudyRewards(studyId ?? ''),
    enabled: Boolean(studyId),
  })
}

/** B7 — save a draft study's threshold and rewards. */
export function useSaveRewards(studyId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RewardsInput) => services.saveRewards(studyId, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: rewardsQueryKey }),
        queryClient.invalidateQueries({ queryKey: studiesQueryKey }),
      ]),
  })
}

/** E4 — claims for one study, or every study (admin) with null. */
export function useRewardClaims(studyId: string | null) {
  return useQuery({ queryKey: [...rewardsQueryKey, 'claims', studyId], queryFn: () => services.listRewardClaims(studyId) })
}

/** E4 — mark a claim as issued. */
export function useMarkRewardIssued() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (claimId: string) => services.markRewardIssued(claimId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: rewardsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['progress'] }),
        // Study stats carry rewards owed (the "Owed" column).
        queryClient.invalidateQueries({ queryKey: studiesQueryKey }),
      ]),
  })
}
