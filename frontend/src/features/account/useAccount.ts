import { useMutation, useQueryClient } from '@tanstack/react-query'
import { currentProfileQueryKey } from '@/features/auth/useCurrentProfile'
import { profilesQueryKey } from '@/features/admin/useUsers'
import { services } from '@/services'
import type { ProfileInput } from '@/services/types'

/** A4 — edit my profile. */
export function useUpdateMyProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => services.updateMyProfile(input),
    onSuccess: (profile) => {
      queryClient.setQueryData(currentProfileQueryKey, profile)
      return queryClient.invalidateQueries({ queryKey: profilesQueryKey })
    },
  })
}

/**
 * A5 — delete-account (R-X7). `leaveProtectedPages` runs before the profile is
 * cleared, so the route guard doesn't bounce to /login on the way out.
 */
export function useDeleteMyAccount(leaveProtectedPages: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => services.deleteMyAccount(),
    onSuccess: () => {
      leaveProtectedPages()
      queryClient.clear()
      queryClient.setQueryData(currentProfileQueryKey, null)
    },
  })
}
