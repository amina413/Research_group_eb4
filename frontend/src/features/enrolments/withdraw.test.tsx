import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@contract/routes'
import { TaskError, WithdrawError } from '@/lib/errors'
import { formatPence } from '@/lib/format'
import { addTaskResponse, enrolmentsTable, listEnrolments, setMockEnrolmentStatus } from '@/mocks/enrolments'
import { mockProfiles } from '@/mocks/profiles'
import { participationSummary } from '@/mocks/progress'
import { notificationsTable, rewardClaimsTable } from '@/mocks/rewards'
import { setMockSession } from '@/mocks/session'
import { MOCK_RESEARCHER_ID, studiesTable } from '@/mocks/studies'
import { MOOD_DAILY } from '@/mocks/tasks'
import { submitTaskResponse, withdrawEnrolment } from '@/services/mock'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const STEPS = '44444444-4444-4444-4444-444444444444' // seeded as full (8 of 8)
const PARTICIPANT = mockProfiles.participant.id
const TODAY = '2026-12-07'

const mine = (studyId: string) => listEnrolments().find((e) => e.participant_id === PARTICIPANT && e.study_id === studyId)
const study = (id: string) => studiesTable.all().find((s) => s.id === id)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
})
afterEach(() => vi.useRealTimers())

describe('withdraw from a study (D10, R-R10)', () => {
  it('asks first, keeps everything on "Stay in the study", then withdraws and frees the place', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    // The dev switcher adds the enrolment without bumping the count; match the real flow.
    const before = study(MOOD)!
    studiesTable.upsert({ ...before, approved_count: before.approved_count + 1 })
    const earned = participationSummary(mine(MOOD)!.id)!.earned_pence
    expect(earned).toBeGreaterThan(0)

    renderAt(ROUTES.participant, 'participant')
    const user = userEvent.setup()
    expect(await screen.findByText('earned so far')).toBeInTheDocument() // summary loaded

    await user.click(await screen.findByRole('button', { name: 'Withdraw from study' }))
    let dialog = await screen.findByRole('dialog', { name: 'Withdraw from Daily Mood & Sleep Study?' })
    expect(within(dialog).getByText(`You'll still receive the ${formatPence(earned)} you've earned so far.`)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Stay in the study' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(mine(MOOD)?.status).toBe('approved')

    await user.click(screen.getByRole('button', { name: 'Withdraw from study' }))
    dialog = await screen.findByRole('dialog', { name: 'Withdraw from Daily Mood & Sleep Study?' })
    await user.click(within(dialog).getByRole('button', { name: 'Withdraw from study' }))

    expect(await screen.findByRole('heading', { name: "You've left Daily Mood & Sleep Study" })).toBeInTheDocument()
    expect(screen.getByText(`You withdrew on ${'7 Dec 2026'}.`, { exact: false })).toBeInTheDocument()
    expect(screen.getByLabelText('Join a study by code')).toBeInTheDocument()

    expect(mine(MOOD)).toMatchObject({ status: 'withdrawn', withdrawn_at: `${TODAY}T10:00:00.000Z` })
    expect(study(MOOD)).toMatchObject({ approved_count: before.approved_count, status: 'recruiting' })
    expect(notificationsTable.all().find((n) => n.user_id === MOCK_RESEARCHER_ID && n.type === 'general')?.title).toBe(
      'A participant left Daily Mood & Sleep Study',
    )
  })

  it('a full study starts recruiting again when a participant leaves (R-R2)', async () => {
    const seeded = enrolmentsTable.all().find((e) => e.study_id === STEPS && e.status === 'approved')!
    enrolmentsTable.upsert({ ...seeded, participant_id: PARTICIPANT })
    expect(study(STEPS)).toMatchObject({ status: 'full', approved_count: 8 })

    setMockSession('participant')
    await withdrawEnrolment(seeded.id)
    expect(study(STEPS)).toMatchObject({ status: 'recruiting', approved_count: 7, recruitment_closed_at: null })
  })

  it('a pending applicant can withdraw from the waiting screen; the count does not change', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'pending')
    const count = study(MOOD)!.approved_count
    const router = renderAt(ROUTES.participantPending, 'participant')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Withdraw application' }))
    const dialog = await screen.findByRole('dialog', { name: 'Withdraw your application?' })
    expect(within(dialog).queryByText(/earned so far/)).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Withdraw application' }))

    expect(await screen.findByRole('heading', { name: "You've left Daily Mood & Sleep Study" })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(ROUTES.participant)
    expect(mine(MOOD)?.status).toBe('withdrawn')
    expect(study(MOOD)!.approved_count).toBe(count)
  })

  it('keeps unlocked rewards, unlocks nothing new and takes no more answers', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const id = mine(MOOD)!.id
    const earned = participationSummary(id)!.earned_pence
    const claimsBefore = rewardClaimsTable.all().filter((c) => c.enrolment_id === id)

    setMockSession('participant')
    await withdrawEnrolment(id)

    await expect(submitTaskResponse({ task_id: MOOD_DAILY, enrolment_id: id, due_date: TODAY, answers: {} })).rejects.toEqual(
      new TaskError('not_open'),
    )
    // Answers arriving later (e.g. a backfill) must not unlock anything.
    addTaskResponse({ task_id: MOOD_DAILY, enrolment_id: id, due_date: TODAY, answers: {} })
    expect(participationSummary(id)!.earned_pence).toBe(earned)
    expect(rewardClaimsTable.all().filter((c) => c.enrolment_id === id)).toEqual(claimsBefore)
    // A milestone reached but not unlocked by the time they left stays locked.
    const [last, ...kept] = [...claimsBefore].reverse()
    rewardClaimsTable.save(rewardClaimsTable.all().filter((c) => c.id !== last.id))
    participationSummary(id)
    expect(rewardClaimsTable.all().filter((c) => c.enrolment_id === id)).toHaveLength(kept.length)
    rewardClaimsTable.save([...rewardClaimsTable.all(), last])

    renderAt(ROUTES.participantRewards, 'participant')
    expect(await screen.findByText("You've left this study. Rewards you unlocked before leaving will still be handed over.")).toBeInTheDocument()
    const tile = (await screen.findByText('Earned so far')).parentElement as HTMLElement
    expect(within(tile).getByText(formatPence(earned))).toBeInTheDocument()
    expect(screen.queryByText('Next')).not.toBeInTheDocument()
  })

  it('the backend refuses to withdraw twice, or from a rejected application', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'rejected')
    setMockSession('participant')
    await expect(withdrawEnrolment(mine(MOOD)!.id)).rejects.toEqual(new WithdrawError('not_active'))

    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved')
    await withdrawEnrolment(mine(MOOD)!.id)
    await expect(withdrawEnrolment(mine(MOOD)!.id)).rejects.toEqual(new WithdrawError('not_active'))
  })

  it('shows researchers how many participants withdrew', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved')
    setMockSession('participant')
    await withdrawEnrolment(mine(MOOD)!.id)

    renderAt(ROUTES.researcherStudy(MOOD), 'researcher')
    const tile = (await screen.findByText('Withdrawn')).parentElement as HTMLElement
    expect(within(tile).getByText('1')).toBeInTheDocument()
  })
})
