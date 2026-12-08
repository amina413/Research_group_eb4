import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { services } from '@/services'
import { studiesQueryKey } from '@/features/studies/useStudies'
import { enrolmentsQueryKey } from './useEnrolments'

const applicantsKey = [...enrolmentsQueryKey, 'applicants'] as const

/** C5 — everyone who applied to one study. */
export function useStudyApplicants(studyId: string) {
  return useQuery({ queryKey: [...applicantsKey, studyId], queryFn: () => services.listStudyApplicants(studyId) })
}

/** E3 — pending applicants on every study (admin). */
export function usePendingApplicants() {
  return useQuery({ queryKey: [...applicantsKey, 'pending'], queryFn: () => services.listPendingApplicants() })
}

/** Approve/reject change enrolments, study counts/status and notifications. */
function useInvalidateAfterReview() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: enrolmentsQueryKey }),
      queryClient.invalidateQueries({ queryKey: studiesQueryKey }),
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    ])
}

/** C5 — approve_enrolment. */
export function useApproveEnrolment() {
  const invalidate = useInvalidateAfterReview()
  return useMutation({ mutationFn: (enrolmentId: string) => services.approveEnrolment(enrolmentId), onSuccess: invalidate })
}

/** C5 — reject_enrolment. */
export function useRejectEnrolment() {
  const invalidate = useInvalidateAfterReview()
  return useMutation({
    mutationFn: ({ enrolmentId, reason }: { enrolmentId: string; reason: string }) => services.rejectEnrolment(enrolmentId, reason),
    onSuccess: invalidate,
  })
}

/** C8 — returns a function that fetches every response for a study (for CSV export). */
export function useFetchStudyResponses() {
  const queryClient = useQueryClient()
  return (studyId: string) =>
    queryClient.fetchQuery({ queryKey: [...enrolmentsQueryKey, 'responses', studyId], queryFn: () => services.getStudyResponses(studyId), staleTime: 0 })
}
