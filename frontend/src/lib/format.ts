/** Display helpers. They format values; they never calculate progress or earnings (R-P5). */

const wholePounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 0, maximumFractionDigits: 0 })
const poundsAndPence = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 2500 → "£25", 1050 → "£10.50" (never "£10.5"). */
export function formatPence(pence: number | null | undefined): string {
  const p = pence ?? 0
  return (p % 100 === 0 ? wholePounds : poundsAndPence).format(p / 100)
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** "2026-11-02" or a timestamp → "2 Nov 2026". Null → "Not set". */
export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Not set'
  const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value)
  return Number.isNaN(date.getTime()) ? 'Not set' : dateFormat.format(date)
}

/** Short, non-identifying label for an enrolment (R-X8): "#3f1c9a". */
export function applicantLabel(enrolmentId: string): string {
  return `#${enrolmentId.replace(/-/g, '').slice(-6)}`
}
