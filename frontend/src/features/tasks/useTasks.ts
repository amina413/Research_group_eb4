import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { services } from '@/services'
import type { TaskInput } from '@/services/types'

export const tasksQueryKey = ['tasks'] as const

/** B5/B6 — a study's tasks with their questions. */
export function useStudyTasks(studyId: string) {
  return useQuery({ queryKey: [...tasksQueryKey, studyId], queryFn: () => services.listStudyTasks(studyId) })
}

/** B5/B6 — create (taskId null) or update a task. Onboarding and progress views change too. */
export function useSaveTask(studyId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string | null; input: TaskInput }) => services.saveTask(studyId, taskId, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tasksQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['enrolments'] }),
        queryClient.invalidateQueries({ queryKey: ['progress'] }),
      ]),
  })
}
