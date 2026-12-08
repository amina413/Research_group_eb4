import { describe, expect, it } from 'vitest'
import { applicantLabel, formatDate, formatPence } from './format'

describe('format helpers', () => {
  it.each([
    [0, '£0'],
    [500, '£5'],
    [1050, '£10.50'],
    [1755, '£17.55'],
    [300000, '£3,000'],
    [null, '£0'],
  ])('formatPence(%s) → %s', (pence, text) => {
    expect(formatPence(pence)).toBe(text)
  })

  it('formats dates and timestamps in UK style, and missing dates as "Not set"', () => {
    expect(formatDate('2026-11-02')).toBe('2 Nov 2026')
    expect(formatDate('2026-12-01T18:30:00Z')).toBe('1 Dec 2026')
    expect(formatDate(null)).toBe('Not set')
  })

  it('labels applicants by the end of their enrolment id, not their name (R-X8)', () => {
    expect(applicantLabel('30000000-0000-4000-8000-000000000019')).toBe('#000019')
  })
})
