/**
 * Date helpers for the mock backend. Dates are ISO `YYYY-MM-DD` strings in UTC,
 * matching Postgres `date` columns.
 */
const DAY_MS = 24 * 60 * 60 * 1000

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Today's date, from the system clock (tests pin it with vi.setSystemTime). */
export function today(): string {
  return isoDate(new Date())
}

export function addDays(date: string, days: number): string {
  return isoDate(new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS))
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

export const maxDate = (a: string, b: string) => (a > b ? a : b)
export const minDate = (a: string, b: string) => (a < b ? a : b)

/** `timestamptz` → `date` (UTC). */
export const dateOf = (timestamp: string) => timestamp.slice(0, 10)
