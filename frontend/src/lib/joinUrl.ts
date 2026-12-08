import { ROUTES } from '@contract/routes'

/**
 * Absolute link encoded in QR codes: `${VITE_APP_URL}/join/${code}` (contract §7).
 * VITE_APP_URL must include the deploy base path; without it, the app's own
 * origin + base path is used.
 */
export function joinUrl(code: string): string {
  const configured = import.meta.env.VITE_APP_URL as string | undefined
  const base = configured || `${window.location.origin}${import.meta.env.BASE_URL}`
  return `${base.replace(/\/+$/, '')}${ROUTES.join(code)}`
}
