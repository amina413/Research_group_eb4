import type { UserRole } from '@contract/database.types'
import { ROUTES } from '@contract/routes'

/** Each role's own area (A3). */
export function homeForRole(role: UserRole): string {
  switch (role) {
    case 'participant':
      return ROUTES.participant
    case 'researcher':
      return ROUTES.researcher
    case 'admin':
      return ROUTES.admin
  }
}

/** Router state set when a signed-out user is sent to the login page. */
export interface LoginRedirectState {
  from?: string
}

/** Only follow internal paths (blocks `//evil.example` and `https://…`). */
export function isSafeInternalPath(path: unknown): path is string {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\')
}

const underPath = (path: string, base: string) => path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`)

/** Whether a remembered page belongs to this role's area (or any signed-in user's), so login can return to it. */
export function canRoleOpen(path: string, role: UserRole): boolean {
  if (underPath(path, ROUTES.settings)) return true
  switch (role) {
    case 'participant':
      return underPath(path, ROUTES.participant) || underPath(path, ROUTES.onboarding('').slice(0, -1))
    case 'researcher':
      return underPath(path, ROUTES.researcher)
    case 'admin':
      return underPath(path, ROUTES.admin)
  }
}
