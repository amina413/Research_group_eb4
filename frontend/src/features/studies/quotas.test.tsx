import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@contract/routes'
import { QuotaError, StudyError } from '@/lib/errors'
import { enrolmentsTable } from '@/mocks/enrolments'
import { studyQuotasTable } from '@/mocks/quotas'
import { setMockSession } from '@/mocks/session'
import { studiesTable } from '@/mocks/studies'
import { approveEnrolment, createStudyQuota, getStudyStats } from '@/services/mock'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const AGE_BAND = 'c1000000-0000-0000-0000-000000000001'
const GENDER = 'c1000000-0000-0000-0000-000000000002'
const SMARTPHONE = 'c1000000-0000-0000-0000-000000000004' // yes_no

const quotasSection = async () => {
  const heading = await screen.findByRole('heading', { name: 'Quotas' })
  const section = heading.closest('section') as HTMLElement
  await within(section).findByRole('heading', { name: 'Add a quota' })
  return section
}

async function choose(user: UserEvent, label: string, option: string) {
  await user.click(screen.getByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name: option }))
}

describe('quotas (C6, R-R9)', () => {
  it('get_study_stats counts approved participants by onboarding answer', async () => {
    setMockSession('researcher')
    const { quotas } = await getStudyStats(MOOD)
    expect(quotas.map((q) => q.choice_label)).toEqual(['18–24', '25–34', '35–44', '45–54', '55 or over'])
    expect(quotas.map((q) => q.target_count)).toEqual([15, 15, 10, 5, 5])
    // Every approved participant answered the required age band question
    expect(quotas.reduce((n, q) => n + q.approved_count, 0)).toBe(18)
  })

  it('shows progress per answer on the dashboard (read only) and links to where they are set', async () => {
    setMockSession('researcher')
    const { quotas } = await getStudyStats(MOOD)
    renderAt(ROUTES.researcherStudy(MOOD), 'researcher')
    const section = (await screen.findByRole('heading', { name: 'Quotas' })).closest('section') as HTMLElement
    expect(await within(section).findByRole('heading', { name: 'Age band' })).toBeInTheDocument()
    const row = within(section).getByText('18–24').closest('li') as HTMLElement
    expect(row).toHaveTextContent(`${quotas[0].approved_count} / 15`)
    // 15 of the study's 50 places (Figma "% of max")
    expect(within(row).getByText('30% of max')).toBeInTheDocument()
    expect(within(section).queryByRole('button', { name: /^Remove quota/ })).not.toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'Change quotas' })).toHaveAttribute('href', ROUTES.researcherStudyTasks(MOOD))
  })

  it('adds a quota on the tasks page, hides answers that already have one, and removes it', async () => {
    renderAt(ROUTES.researcherStudyTasks(MOOD), 'researcher')
    const user = userEvent.setup()
    const section = await quotasSection()

    // Age band already has a quota for every answer
    expect(within(section).getByRole('combobox', { name: 'Answer' })).toBeDisabled()

    await choose(user, 'Question', 'Gender')
    await choose(user, 'Answer', 'Woman')
    await user.type(within(section).getByLabelText('Target'), '0')
    await user.click(within(section).getByRole('button', { name: 'Add quota' }))
    expect(within(section).getByLabelText('Target')).toHaveAccessibleDescription('Enter a whole number, 1 or more of 50 max')

    await user.clear(within(section).getByLabelText('Target'))
    expect(within(section).getByLabelText('Target')).toHaveAccessibleDescription('Enter a whole number, 1 or more of 50 max')
    await user.type(within(section).getByLabelText('Target'), '25')
    expect(within(section).getByLabelText('Target')).toHaveAccessibleDescription('Enter a whole number, 1 or more 50% of max')
    await user.click(within(section).getByRole('button', { name: 'Add quota' }))

    expect(await within(section).findByRole('heading', { name: 'Gender' })).toBeInTheDocument()
    expect(studyQuotasTable.all()).toContainEqual(expect.objectContaining({ study_id: MOOD, question_id: GENDER, choice_value: 'woman', target_count: 25 }))

    await user.click(within(section).getByRole('combobox', { name: 'Answer' }))
    expect(screen.queryByRole('option', { name: 'Woman' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(within(section).getByRole('button', { name: 'Remove quota Gender: Woman' }))
    await waitFor(() => expect(within(section).queryByRole('heading', { name: 'Gender' })).not.toBeInTheDocument())
    expect(studyQuotasTable.all().some((q) => q.question_id === GENDER)).toBe(false)
  })

  it('approving someone moves the matching quota, and quotas never block approval', async () => {
    setMockSession('researcher')
    const pending = enrolmentsTable.all().find((e) => e.study_id === MOOD && e.status === 'pending')
    if (!pending) throw new Error('seed has pending applicants')
    // A quota that is already met still allows approval
    studyQuotasTable.save(studyQuotasTable.all().map((q) => ({ ...q, target_count: 1 })))
    const before = (await getStudyStats(MOOD)).quotas.reduce((n, q) => n + q.approved_count, 0)
    await approveEnrolment(pending.id)
    const after = (await getStudyStats(MOOD)).quotas.reduce((n, q) => n + q.approved_count, 0)
    expect(after).toBe(before + 1)
  })

  it('the service only accepts single-choice onboarding questions, once per answer', async () => {
    setMockSession('researcher')
    await expect(createStudyQuota(MOOD, { question_id: SMARTPHONE, choice_value: 'yes', target_count: 5 })).rejects.toEqual(new QuotaError('invalid_question'))
    await expect(createStudyQuota(MOOD, { question_id: AGE_BAND, choice_value: '18_24', target_count: 5 })).rejects.toEqual(new QuotaError('duplicate'))
    setMockSession('participant')
    await expect(createStudyQuota(MOOD, { question_id: GENDER, choice_value: 'man', target_count: 5 })).rejects.toEqual(new StudyError('not_found'))
  })

  it('shows quota progress on the participants page while reviewing', async () => {
    renderAt(ROUTES.researcherStudyParticipants(MOOD), 'researcher')
    const user = userEvent.setup()
    await user.click(await screen.findByText('Quota progress'))
    expect(await screen.findByRole('heading', { name: 'Age band' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Remove quota/ })).not.toBeInTheDocument()
  })
})

describe('public contact on the study form (contract 2026-12-07)', () => {
  it('checks the email and saves the contact fields', async () => {
    renderAt(ROUTES.researcherNewStudy, 'researcher')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Study title'), 'Hydration habits')
    await user.type(screen.getByLabelText('Target number of participants'), '20')
    await user.type(screen.getByLabelText('Name'), 'Dr A. Smith')
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    fireEvent.submit(screen.getByRole('button', { name: /save/i }).closest('form') as HTMLFormElement)
    expect(await screen.findByText('Enter a valid email address, like name@example.ac.uk', { selector: '[id$="-error"]' })).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'a.smith@example.ac.uk')
    fireEvent.submit(screen.getByRole('button', { name: /save/i }).closest('form') as HTMLFormElement)
    await waitFor(() =>
      expect(studiesTable.all().find((s) => s.title === 'Hydration habits')).toMatchObject({ contact_name: 'Dr A. Smith', contact_email: 'a.smith@example.ac.uk', recruitment_closed_at: null }),
    )
  })
})
