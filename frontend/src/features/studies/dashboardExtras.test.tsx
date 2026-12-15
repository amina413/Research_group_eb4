import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@contract/routes'
import { applicantLabel, formatPence } from '@/lib/format'
import { findProfileById } from '@/mocks/accounts'
import { addDays } from '@/mocks/dates'
import { enrolmentsTable, taskResponsesTable } from '@/mocks/enrolments'
import { mockProfiles } from '@/mocks/profiles'
import { participationSummary } from '@/mocks/progress'
import { rewardClaimsTable, rewardsTable } from '@/mocks/rewards'
import { setMockSession } from '@/mocks/session'
import { STEPS_DAILY, tasksTable } from '@/mocks/tasks'
import { getStudyStats } from '@/services/mock'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const STEPS = '44444444-4444-4444-4444-444444444444'
const TODAY = '2026-12-07'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
})
afterEach(() => vi.useRealTimers())

const response = (task_id: string, enrolment_id: string, day: string) => ({
  id: crypto.randomUUID(),
  task_id,
  enrolment_id,
  due_date: day,
  answers: {},
  submitted_at: `${day}T19:00:00Z`,
})

describe('"Active this week" on the study dashboard (get_study_stats.active_this_week)', () => {
  it('counts approved participants with a progress-task response in the last 7 days', async () => {
    const steps = enrolmentsTable.all().filter((e) => e.study_id === STEPS && e.status === 'approved')
    const ids = new Set(steps.map((e) => e.id))
    const onboarding = tasksTable.all().find((t) => t.study_id === STEPS && t.task_type === 'onboarding')!
    const [today, sixDaysAgo, sevenDaysAgo, onlyOnboarding, withdrawn] = steps
    enrolmentsTable.upsert({ ...withdrawn, status: 'withdrawn', withdrawn_at: `${TODAY}T09:00:00Z` })
    taskResponsesTable.save([
      ...taskResponsesTable.all().filter((r) => !ids.has(r.enrolment_id)),
      response(STEPS_DAILY, today.id, TODAY),
      response(STEPS_DAILY, sixDaysAgo.id, addDays(TODAY, -6)), // first day of the window
      response(STEPS_DAILY, sevenDaysAgo.id, addDays(TODAY, -7)), // just outside
      response(onboarding.id, onlyOnboarding.id, TODAY), // doesn't count towards progress
      response(STEPS_DAILY, withdrawn.id, TODAY), // no longer approved
    ])

    setMockSession('researcher')
    expect((await getStudyStats(STEPS)).active_this_week).toBe(2)

    renderAt(ROUTES.researcherStudy(STEPS), 'researcher')
    const tile = (await screen.findByText('Active this week')).parentElement as HTMLElement
    expect(within(tile).getByText('2')).toBeInTheDocument()
  })
})

describe('"Owed" per participant (get_participation_summary.owed_pence)', () => {
  it('is what was unlocked but not yet handed over', () => {
    const first = enrolmentsTable.all().find((e) => e.study_id === MOOD && e.status === 'approved')!
    const before = participationSummary(first.id)!
    expect(before.owed_pence).toBe(before.earned_pence) // nothing issued in the seed
    expect(before.owed_pence).toBeGreaterThan(0)

    const [issued] = rewardClaimsTable.all().filter((c) => c.enrolment_id === first.id && c.status === 'unlocked')
    rewardClaimsTable.upsert({ ...issued, status: 'issued', issued_at: `${TODAY}T10:00:00Z` })
    const amount = rewardsTable.all().find((r) => r.id === issued.reward_id)!.amount_pence ?? 0
    const after = participationSummary(first.id)!
    expect(after.earned_pence).toBe(before.earned_pence) // issued still counts as earned
    expect(after.owed_pence).toBe(before.owed_pence - amount)
  })

  it('shows on the participant progress table, and "Nothing owed" once everything is issued', async () => {
    const [first, second] = enrolmentsTable.all().filter((e) => e.study_id === MOOD && e.status === 'approved')
    const owed = participationSummary(first.id)!.owed_pence
    participationSummary(second.id)
    rewardClaimsTable.save(rewardClaimsTable.all().map((c) => (c.enrolment_id === second.id ? { ...c, status: 'issued' as const, issued_at: `${TODAY}T10:00:00Z` } : c)))

    renderAt(ROUTES.researcherStudy(MOOD), 'researcher')
    const table = await screen.findByRole('table')
    expect(within(table).getByRole('columnheader', { name: 'Owed' })).toBeInTheDocument()
    const row = (id: string) => within(table).getByText(applicantLabel(id)).closest('tr') as HTMLElement
    await waitFor(() => expect(within(row(second.id)).getByText('Nothing owed')).toBeInTheDocument())
    const cells = within(row(first.id)).getAllByRole('cell')
    expect(cells[cells.length - 1]).toHaveTextContent(formatPence(owed))
  })
})

describe('reminder emails setting /settings (D8, R-M10)', () => {
  it('a participant turns reminder emails off and on; it saves straight away', async () => {
    renderAt(ROUTES.settings, 'participant')
    const user = userEvent.setup()
    const box = await screen.findByRole('checkbox', { name: 'Email me reminders' })
    expect(box).toBeChecked()
    expect(box).toHaveAccessibleDescription(/When a task is due/)

    await user.click(box)
    expect(await screen.findByText('Reminder emails are off.')).toBeInTheDocument()
    expect(findProfileById(mockProfiles.participant.id)?.email_reminders).toBe(false)
    expect(screen.getByRole('checkbox', { name: 'Email me reminders' })).not.toBeChecked()

    await user.click(screen.getByRole('checkbox', { name: 'Email me reminders' }))
    expect(await screen.findByText('Reminder emails are on.')).toBeInTheDocument()
    expect(findProfileById(mockProfiles.participant.id)?.email_reminders).toBe(true)
  })

  it('leaves the other details alone when saving the setting', async () => {
    renderAt(ROUTES.settings, 'participant')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('checkbox', { name: 'Email me reminders' }))
    await screen.findByText('Reminder emails are off.')
    expect(findProfileById(mockProfiles.participant.id)).toMatchObject({ full_name: 'Pat Participant', date_of_birth: '2001-04-12' })
  })

  it('is only shown to participants', async () => {
    renderAt(ROUTES.settings, 'researcher')
    expect(await screen.findByRole('heading', { name: 'Your details' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Reminders' })).not.toBeInTheDocument()
  })
})
