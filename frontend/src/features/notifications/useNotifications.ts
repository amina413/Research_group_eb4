import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { services } from '@/services'

export const notificationsQueryKey = ['notifications'] as const

/** D7 — the signed-in user's notifications. */
export function useMyNotifications() {
  const { data: profile } = useCurrentProfile()
  return useQuery({
    queryKey: [...notificationsQueryKey, profile?.id],
    queryFn: () => services.listMyNotifications(),
    enabled: Boolean(profile),
  })
}

/** D7 — mark one as read. */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => services.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
  })
}
