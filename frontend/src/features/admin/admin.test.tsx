import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@contract/routes'
import { findAccountByEmail, findProfileById, listProfiles as allProfiles } from '@/mocks/accounts'
import { enrolmentsTable } from '@/mocks/enrolments'
import { mockProfiles } from '@/mocks/profiles'
import { rewardClaimsTable } from '@/mocks/rewards'
import { setMockSession } from '@/mocks/session'
import { studiesTable } from '@/mocks/studies'
import { updateUserRole } from '@/services/mock'
import { renderAt } from '@/test/renderRoute'

const AMARA = '20000000-0000-4000-8000-000000000001' // Amara Ahmed, generated participant 1

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-07T10:00:00Z'))
})
afterEach(() => vi.useRealTimers())

const section = (name: string) => screen.getByRole('heading', { name }).closest('section') as HTMLElement

describe('admin overview /admin (E1, E3, E4)', () => {
  it('shows summary tiles and every study with its researcher', async () => {
    renderAt(ROUTES.admin, 'admin')
    expect(await screen.findByRole('heading', { name: 'Admin overview' })).toBeInTheDocument()

    const studies = section('All studies')
    const rows = await within(studies).findAllByRole('row')
    expect(rows.slice(1)).toHaveLength(studiesTable.all().length)
    const mood = within(studies).getByRole('cell', { name: 'Daily Mood & Sleep Study' }).closest('tr') as HTMLElement
    expect(within(mood).getByText('Rae Researcher')).toBeInTheDocument()
    expect(within(mood).getByText('18 / 50')).toBeInTheDocument()
    expect(within(studies).getByText('Hydration Diary (draft)')).toBeInTheDocument()

    const pending = enrolmentsTable.all().filter((e) => e.status === 'pending').length
    const tile = (label: string) => screen.getByText(label).parentElement as HTMLElement
    await waitFor(() => expect(within(tile('Applicants waiting')).getByText(String(pending))).toBeInTheDocument())
    const waiting = rewardClaimsTable.all().filter((c) => c.status === 'unlocked').length
    await waitFor(() => expect(within(tile('Rewards waiting')).getByText(String(waiting))).toBeInTheDocument())
  })

  it('approves an applicant on any study (E3)', async () => {
    renderAt(ROUTES.admin, 'admin')
    const user = userEvent.setup()
    await screen.findByRole('heading', { name: 'Applicants waiting for review' })
    const table = await within(section('Applicants waiting for review')).findByRole('table')
    expect(within(table).getAllByRole('cell', { name: 'Daily Mood & Sleep Study' }).length).toBeGreaterThan(0)

    const before = enrolmentsTable.all().filter((e) => e.status === 'pending').length
    const [first] = within(table).getAllByRole('button', { name: /^Approve #/ })
    await user.click(first)
    await waitFor(() => expect(enrolmentsTable.all().filter((e) => e.status === 'pending')).toHaveLength(before - 1))
    expect(enrolmentsTable.all().find((e) => e.reviewed_by === mockProfiles.admin.id)?.status).toBe('approved')
  })

  it('marks a reward issued from the cross-study list (E4)', async () => {
    renderAt(ROUTES.admin, 'admin')
    const user = userEvent.setup()
    await screen.findByRole('heading', { name: 'Rewards to hand over' })
    const claims = section('Rewards to hand over')
    const [first] = await within(claims).findAllByRole('button', { name: /^Mark .* as issued$/ })
    const before = rewardClaimsTable.all().filter((c) => c.status === 'unlocked').length
    await user.click(first)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Mark issued' }))
    await waitFor(() => expect(rewardClaimsTable.all().filter((c) => c.status === 'unlocked')).toHaveLength(before - 1))
  })
})

describe('manage users /admin/users (E2, A6)', () => {
  it('lists, searches and filters users', async () => {
    renderAt(ROUTES.adminUsers, 'admin')
    const user = userEvent.setup()
    expect(await screen.findByText(`Showing ${allProfiles().length} of ${allProfiles().length} users`)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search by name or email'), 'amara')
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.length).toBeGreaterThan(0)
    rows.forEach((r) => expect(r).toHaveTextContent(/amara/i))

    await user.clear(screen.getByLabelText('Search by name or email'))
    await user.click(screen.getByRole('tab', { name: 'Researchers' }))
    expect(screen.getByText('Showing 1 of 43 users')).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Rae Researcher' })).toBeInTheDocument()
  })

  it("changes another user's role, but never the admin's own (R-X4)", async () => {
    renderAt(ROUTES.adminUsers, 'admin')
    const user = userEvent.setup()
    await screen.findByRole('cell', { name: 'Ada Admin' })

    const own = screen.getByRole('cell', { name: 'Ada Admin' }).closest('tr') as HTMLElement
    expect(within(own).getByText('Admin (you)')).toBeInTheDocument()
    expect(within(own).queryByRole('combobox')).not.toBeInTheDocument()

    const amara = findProfileById(AMARA)?.full_name ?? ''
    await user.click(screen.getByRole('combobox', { name: `Role for ${amara}` }))
    await user.click(await screen.findByRole('option', { name: 'Researcher' }))
    await waitFor(() => expect(findProfileById(AMARA)?.role).toBe('researcher'))
  })

  it('the service refuses role changes from non-admins and on yourself', async () => {
    setMockSession('researcher')
    await expect(updateUserRole(AMARA, 'admin')).rejects.toThrow('Only admins can change roles')
    setMockSession('admin')
    await expect(updateUserRole(mockProfiles.admin.id, 'participant')).rejects.toThrow('Admins cannot change their own role')
  })
})

describe('account settings /settings (A4, A5)', () => {
  it('validates and saves profile changes', async () => {
    renderAt(ROUTES.settings, 'participant')
    const user = userEvent.setup()
    const name = await screen.findByLabelText('Full name')
    expect(name).toHaveValue('Pat Participant')
    expect(screen.getByLabelText('Email')).toHaveValue(mockProfiles.participant.email)

    await user.clear(name)
    // jsdom ignores typed characters in date inputs
    fireEvent.change(screen.getByLabelText('Date of birth (optional)'), { target: { value: '2030-01-01' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('2 things to fix before submission')).toBeInTheDocument()
    expect(name).toHaveAccessibleDescription('Enter your full name')
    expect(screen.getByLabelText('Date of birth (optional)')).toHaveAccessibleDescription('Date of birth must be in the past')

    await user.type(name, 'Pat Jones')
    fireEvent.change(screen.getByLabelText('Date of birth (optional)'), { target: { value: '1998-04-12' } })
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Your details have been saved.')).toBeInTheDocument()
    expect(findProfileById(mockProfiles.participant.id)).toMatchObject({ full_name: 'Pat Jones', date_of_birth: '1998-04-12' })
  })

  it('deletes the account after confirming, signs out and goes home (R-X7)', async () => {
    const router = renderAt(ROUTES.settings, 'participant')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Delete my account' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete your account?' })

    await user.click(within(dialog).getByRole('button', { name: 'Keep my account' }))
    expect(findAccountByEmail(mockProfiles.participant.email)).toBeDefined()

    await user.click(screen.getByRole('button', { name: 'Delete my account' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete account' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(ROUTES.home))
    expect(findAccountByEmail(mockProfiles.participant.email)).toBeUndefined()
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })
})
