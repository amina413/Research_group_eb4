import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import { listProfiles } from '@/mocks/accounts'
import { getStudyResponses, listStudyApplicants } from '@/services/mock'
import { applicantsCsv, responsesCsv } from './exportCsv'

const MOOD = '11111111-1111-1111-1111-111111111111'

describe('CSV export (C8, R-X8)', () => {
  it('participants CSV has one row per applicant, readable answers, and no names or emails', async () => {
    const applicants = await listStudyApplicants(MOOD)
    const csv = applicantsCsv(applicants)
    const { data, meta } = Papa.parse<Record<string, string>>(csv, { header: true })

    expect(data).toHaveLength(applicants.length)
    expect(meta.fields).toEqual(expect.arrayContaining(['enrolment_id', 'status', 'source', 'consented_at', 'Age band', 'Do you own a smartphone?']))
    expect(data.map((r) => r.enrolment_id)).toEqual(applicants.map((a) => a.enrolment.id))
    expect(data.every((r) => ['', 'Yes', 'No'].includes(r['Do you own a smartphone?']))).toBe(true)
    for (const p of listProfiles()) {
      expect(csv).not.toContain(p.email)
      expect(csv).not.toContain(p.full_name)
    }
  })

  it('responses CSV has one row per answered question', async () => {
    const responses = await getStudyResponses(MOOD)
    const { data, meta } = Papa.parse<Record<string, string>>(responsesCsv(responses), { header: true })
    expect(meta.fields).toEqual(['enrolment_id', 'task', 'task_type', 'due_date', 'submitted_at', 'question', 'answer'])
    expect(data.length).toBeGreaterThan(responses.responses.length)
    expect(data.some((r) => r.task === 'Daily check-in' && r.question === 'Steps today' && / steps$/.test(r.answer))).toBe(true)
  })
})
