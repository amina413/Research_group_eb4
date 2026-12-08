import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { EnrolmentRow } from '@contract/database.types'
import { useMyEnrolments } from '@/features/enrolments/useEnrolments'
import { services } from '@/services'
import type { SubmitTaskResponseInput } from '@/services/types'

export const progressQueryKey = ['progress'] as const

/** The participant's current study: their newest approved enrolment (R-R5). */
export function currentEnrolment(enrolments: EnrolmentRow[]): EnrolmentRow | undefined {
  return enrolments
    .filter((e) => e.status === 'approved')
    .sort((a, b) => b.applied_at.localeCompare(a.applied_at))[0]
}

/** The newest enrolment of any status, for the not-in-a-study states. */
export function latestEnrolment(enrolments: EnrolmentRow[]): EnrolmentRow | undefined {
  return [...enrolments].sort((a, b) => b.applied_at.localeCompare(a.applied_at))[0]
}

export function useCurrentEnrolment() {
  const query = useMyEnrolments()
  return { ...query, enrolment: query.data ? currentEnrolment(query.data) : undefined }
}

/** D1, D3, D4, D9 — get_participation_summary. Displayed as returned (R-P5). */
export function useParticipationSummary(enrolmentId: string | undefined) {
  return useQuery({
    queryKey: [...progressQueryKey, 'summary', enrolmentId],
    queryFn: () => services.getParticipationSummary(enrolmentId ?? ''),
    enabled: Boolean(enrolmentId),
  })
}

/** D1 — the latest check-ins, shown as a list (no missed days: that needs the backend's schedule). */
export function useRecentCheckIns(enrolmentId: string | undefined, limit = 5) {
  return useQuery({
    queryKey: [...progressQueryKey, 'recent', enrolmentId, limit],
    queryFn: () => services.listRecentCheckIns(enrolmentId ?? '', limit),
    enabled: Boolean(enrolmentId),
  })
}

/** D1 — progress tasks open today. */
export function useTodayTasks(enrolmentId: string | undefined) {
  return useQuery({
    queryKey: [...progressQueryKey, 'today', enrolmentId],
    queryFn: () => services.listTodayTasks(enrolmentId ?? ''),
    enabled: Boolean(enrolmentId),
  })
}

/** D2 — one task as the participant opens it. */
export function useParticipantTask(taskId: string) {
  return useQuery({ queryKey: [...progressQueryKey, 'task', taskId], queryFn: () => services.getParticipantTask(taskId) })
}

/** D2 — submit a response; progress, tasks, rewards and notifications may all change. */
export function useSubmitTaskResponse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SubmitTaskResponseInput) => services.submitTaskResponse(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: progressQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['rewards'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]),
  })
}
