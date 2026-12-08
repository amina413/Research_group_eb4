import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { services } from '@/services'
import type { QuotaInput, StudyInput } from '@/services/types'

export const studiesQueryKey = ['studies'] as const

/** B1 — the signed-in researcher's studies. */
export function useMyStudies() {
  const { data: profile } = useCurrentProfile()
  return useQuery({
    queryKey: [...studiesQueryKey, 'mine', profile?.id],
    queryFn: () => services.listMyStudies(),
    enabled: profile?.role === 'researcher',
  })
}

/** E1 — every study (admin). */
export function useAllStudies() {
  return useQuery({ queryKey: [...studiesQueryKey, 'all'], queryFn: () => services.listAllStudies() })
}

export function useStudy(studyId: string | undefined) {
  return useQuery({
    queryKey: [...studiesQueryKey, 'detail', studyId],
    queryFn: () => services.getStudy(studyId ?? ''),
    enabled: Boolean(studyId),
  })
}

/** C6 — get_study_stats. */
const statsQuery = (studyId: string) => ({ queryKey: [...studiesQueryKey, 'stats', studyId], queryFn: () => services.getStudyStats(studyId) })

export function useStudyStats(studyId: string) {
  return useQuery(statsQuery(studyId))
}

/** get_study_stats for several studies (e.g. the "Owed" column), keyed by study id. Shares the cache with useStudyStats. */
export function useStudiesStats(studyIds: string[]) {
  return useQueries({
    queries: studyIds.map(statsQuery),
    combine: (results) => Object.fromEntries(studyIds.map((id, i) => [id, results[i]])),
  })
}

/** B3 */
export function useRecruitmentSources(studyId: string) {
  return useQuery({ queryKey: [...studiesQueryKey, 'sources', studyId], queryFn: () => services.listRecruitmentSources(studyId) })
}

function useInvalidateStudies() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: studiesQueryKey })
}

/** B1 */
export function useCreateStudy() {
  const invalidate = useInvalidateStudies()
  return useMutation({ mutationFn: (input: StudyInput) => services.createStudy(input), onSuccess: invalidate })
}

/** B1 */
export function useUpdateStudy(studyId: string) {
  const invalidate = useInvalidateStudies()
  return useMutation({ mutationFn: (input: StudyInput) => services.updateStudy(studyId, input), onSuccess: invalidate })
}

/** B2 */
export function usePublishStudy(studyId: string) {
  const invalidate = useInvalidateStudies()
  return useMutation({ mutationFn: () => services.publishStudy(studyId), onSuccess: invalidate })
}

/** B3 */
export function useCreateRecruitmentSource(studyId: string) {
  const invalidate = useInvalidateStudies()
  return useMutation({ mutationFn: (label: string) => services.createRecruitmentSource(studyId, label), onSuccess: invalidate })
}

/** C6, R-R9 — add a quota; stats (which carry quota progress) refetch. */
export function useCreateStudyQuota(studyId: string) {
  const invalidate = useInvalidateStudies()
  return useMutation({ mutationFn: (input: QuotaInput) => services.createStudyQuota(studyId, input), onSuccess: invalidate })
}

/** C6, R-R9 — remove a quota. */
export function useDeleteStudyQuota() {
  const invalidate = useInvalidateStudies()
  return useMutation({ mutationFn: (quotaId: string) => services.deleteStudyQuota(quotaId), onSuccess: invalidate })
}
