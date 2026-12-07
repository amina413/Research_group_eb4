import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UserRole } from '@contract/database.types'
import { services } from '@/services'

export const profilesQueryKey = ['profiles'] as const

/** E2 — every user (admin). */
export function useProfiles() {
  return useQuery({ queryKey: profilesQueryKey, queryFn: () => services.listProfiles() })
}

/** A6 — change another user's role (R-X4). */
export function useUpdateUserRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) => services.updateUserRole(userId, role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profilesQueryKey }),
  })
}
