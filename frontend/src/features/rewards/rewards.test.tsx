import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@contract/routes'
import { StudyError } from '@/lib/errors'
import { rewardClaimsTable, rewardsTable } from '@/mocks/rewards'
import { setMockSession } from '@/mocks/session'
import { studiesTable } from '@/mocks/studies'
import { saveRewards } from '@/services/mock'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const DRAFT = '66666666-6666-6666-6666-666666666666'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-07T10:00:00Z'))
})
afterEach(() => vi.useRealTimers())

describe('rewards set-up for a draft study (B7)', () => {
  it('hides milestones below the threshold, checks amounts, and saves (R-M4–R-M6)', async () => {
    renderAt(ROUTES.researcherStudyRewards(DRAFT), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('combobox', { name: 'Payment threshold' }))
    await user.click(await screen.findByRole('option', { name: '30% complete' }))
    expect(screen.getByRole('checkbox', { name: 'Reward at 10%' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'Reward at 20%' })).toBeDisabled()

    await user.click(screen.getByRole('checkbox', { name: 'Reward at 30%' }))
    await user.type(screen.getByRole('textbox', { name: 'Reward name at 30%' }), '£10 voucher')
    await user.type(screen.getByRole('textbox', { name: 'Payment in pounds at 30%' }), 'ten')
    await user.click(screen.getByRole('checkbox', { name: 'Reward at 100%' }))
    await user.type(screen.getByRole('textbox', { name: 'Reward name at 100%' }), 'Keep your wearable')
    await user.click(screen.getByRole('button', { name: 'Save rewards' }))

    expect(await screen.findByText('1 thing to fix before submission')).toBeInTheDocument()
    expect(screen.getByText('30%: enter an amount in pounds, e.g. 5 or 7.50')).toBeInTheDocument()

    const amount = screen.getByRole('textbox', { name: 'Payment in pounds at 30%' })
    await user.clear(amount)
    await user.type(amount, '10')
    // Device is the default at 100%; add a final payment
    await user.type(screen.getByRole('textbox', { name: 'Payment in pounds at 100%' }), '7.50')
    expect(screen.getByText(/Budget: £17\.50 maximum per participant × 30 participants = £525/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save rewards' }))

    expect(await screen.findByText('Rewards saved.')).toBeInTheDocument()
    expect(studiesTable.all().find((s) => s.id === DRAFT)?.payment_threshold_percent).toBe(30)
    const rows = rewardsTable.all().filter((r) => r.study_id === DRAFT).sort((a, b) => a.completion_percent - b.completion_percent)
    expect(rows).toEqual([
      expect.objectContaining({ completion_percent: 30, reward_type: 'voucher', amount_pence: 1000, title: '£10 voucher' }),
      expect.objectContaining({ completion_percent: 100, reward_type: 'device', amount_pence: 750, title: 'Keep your wearable' }),
    ])
  }, 15_000) // many typed fields; slower under a full parallel run

  it('only offers "Keep the device" at 100% (R-M5)', async () => {
    renderAt(ROUTES.researcherStudyRewards(DRAFT), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('checkbox', { name: 'Reward at 50%' }))
    await user.click(screen.getByRole('combobox', { name: 'Reward type at 50%' }))
    expect(await screen.findByRole('option', { name: 'Voucher' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Badge' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Keep the device' })).not.toBeInTheDocument()
  })

  it('the backend refuses to change rewards once a study is published (R-M7)', async () => {
    setMockSession('researcher')
    await expect(saveRewards(MOOD, { payment_threshold_percent: 0, rewards: [] })).rejects.toEqual(new StudyError('not_draft'))
  })
})

describe('rewards for a published study (B7 locked, E4)', () => {
  it('shows the locked milestones with running totals', async () => {
    renderAt(ROUTES.researcherStudyRewards(MOOD), 'researcher')
    expect(await screen.findByText('Rewards and the payment threshold are locked because the study is published.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save rewards' })).not.toBeInTheDocument()

    const table = screen.getAllByRole('table')[0]
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(9)
    expect(within(rows[0]).getAllByText('£20')).toHaveLength(2) // payment and running total
    expect(within(rows[1]).getByText('£25')).toBeInTheDocument()
    expect(within(rows[8]).getByText('£65')).toBeInTheDocument() // £20 + 7 × £5 + £10
  })

  it('lists unlocked rewards and marks one as issued after confirming (R-P4)', async () => {
    renderAt(ROUTES.researcherStudyRewards(MOOD), 'researcher')
    const user = userEvent.setup()
    expect(await screen.findByRole('heading', { name: 'Rewards to hand over' })).toBeInTheDocument()

    const buttons = await screen.findAllByRole('button', { name: /^Mark .* as issued$/ })
    expect(buttons.length).toBeGreaterThan(0)
    const waitingBefore = rewardClaimsTable.all().filter((c) => c.status === 'unlocked').length

    await user.click(buttons[0])
    const dialog = await screen.findByRole('dialog', { name: 'Mark reward as issued?' })
    await user.click(within(dialog).getByRole('button', { name: 'Mark issued' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const claims = rewardClaimsTable.all()
    expect(claims.filter((c) => c.status === 'unlocked')).toHaveLength(waitingBefore - 1)
    expect(claims.find((c) => c.status === 'issued')?.issued_at).toBe('2026-12-07T10:00:00.000Z')
    expect(await screen.findAllByText('Issued')).not.toHaveLength(0)
  })
})
