import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ROUTES } from '@contract/routes'
import { enrolmentsTable } from '@/mocks/enrolments'
import { recruitmentSourcesTable } from '@/mocks/recruitmentSources'
import { notificationsTable, rewardClaimsTable } from '@/mocks/rewards'
import { studiesTable } from '@/mocks/studies'
import { applicantLabel, formatPence } from '@/lib/format'
import { setMockSession } from '@/mocks/session'
import { getParticipationSummary, getStudyStats } from '@/services/mock'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const DRAFT = '66666666-6666-6666-6666-666666666666'
const h1 = (name: string) => screen.findByRole('heading', { level: 1, name })

describe('My studies /researcher (B1)', () => {
  it('greets the researcher by name', async () => {
    renderAt(ROUTES.researcher, 'researcher')
    expect(await screen.findByText('Welcome back, Rae Researcher')).toBeInTheDocument()
  })

  it('lists the researcher’s studies with status and recruitment', async () => {
    renderAt(ROUTES.researcher, 'researcher')
    expect(await h1('My studies')).toBeInTheDocument()

    const table = await screen.findByRole('table')
    const mood = within(table).getByRole('link', { name: 'Daily Mood & Sleep Study' })
    expect(mood).toHaveAttribute('href', ROUTES.researcherStudy(MOOD))
    const row = mood.closest('tr') as HTMLElement
    expect(within(row).getByText('Recruiting')).toBeInTheDocument()
    expect(within(row).getByText('18 / 50')).toBeInTheDocument()
    expect(within(table).getAllByRole('row')).toHaveLength(5) // header + 4 studies
  })

  it('shows rewards owed per study from get_study_stats, linking to the Rewards tab', async () => {
    setMockSession('researcher')
    const { rewards_owed_count: count, rewards_owed_pence: pence } = await getStudyStats(MOOD)
    expect(count).toBe(rewardClaimsTable.all().filter((c) => c.status === 'unlocked' && enrolmentsTable.all().find((e) => e.id === c.enrolment_id)?.study_id === MOOD).length)
    expect(pence).toBeGreaterThan(0)

    renderAt(ROUTES.researcher, 'researcher')
    const table = await screen.findByRole('table')
    const row = within(table).getByRole('link', { name: 'Daily Mood & Sleep Study' }).closest('tr') as HTMLElement
    const owed = await within(row).findByRole('link', { name: `${formatPence(pence)} (${count} rewards)` })
    expect(owed).toHaveAttribute('href', ROUTES.researcherStudyRewards(MOOD))
    const draft = within(table).getByRole('link', { name: 'Hydration Diary (draft)' }).closest('tr') as HTMLElement
    expect(within(draft).getByText('—')).toBeInTheDocument()
  })

  it('the Owed figure drops after a reward is marked issued', async () => {
    renderAt(ROUTES.researcherStudyRewards(MOOD), 'researcher')
    const user = userEvent.setup()
    setMockSession('researcher')
    const before = await getStudyStats(MOOD)
    const [first] = await screen.findAllByRole('button', { name: /^Mark .* as issued$/ })
    await user.click(first)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Mark issued' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const after = await getStudyStats(MOOD)
    expect(after.rewards_owed_count).toBe(before.rewards_owed_count - 1)
    expect(after.rewards_owed_pence).toBeLessThan(before.rewards_owed_pence)
  })

  it('filters by the Draft tab', async () => {
    renderAt(ROUTES.researcher, 'researcher')
    const user = userEvent.setup()
    await screen.findByRole('table')
    await user.click(screen.getByRole('tab', { name: 'Draft' }))

    const table = screen.getByRole('table')
    expect(within(table).getByRole('link', { name: 'Hydration Diary (draft)' })).toBeInTheDocument()
    expect(within(table).queryByRole('link', { name: 'Daily Mood & Sleep Study' })).not.toBeInTheDocument()
  })

  it('shows the empty state when the researcher has no studies', async () => {
    studiesTable.save([])
    renderAt(ROUTES.researcher, 'researcher')
    expect(await screen.findByText("You haven't created any studies yet.")).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Set up your first study' })).toHaveAttribute('href', ROUTES.researcherNewStudy)
  })
})

describe('Set up a study /researcher/studies/new (B1)', () => {
  it('shows errors for a missing title, a bad target and an end date before the start', async () => {
    renderAt(ROUTES.researcherNewStudy, 'researcher')
    const user = userEvent.setup()
    await h1('Set up a study')

    await user.type(screen.getByLabelText('Target number of participants'), '0')
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-03-01' } })
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2027-02-01' } })
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByText('3 things to fix before submission')).toBeInTheDocument()
    expect(screen.getByLabelText('Study title')).toHaveAccessibleDescription('Enter a study title')
    expect(screen.getByLabelText('Target number of participants')).toHaveAccessibleDescription(
      'Enter a whole number of participants, 1 or more',
    )
    expect(screen.getByLabelText('End date')).toHaveAccessibleDescription('The end date must be after the start date')
  })

  it('saves a draft with a default QR source and goes on to step 2 of the set-up', async () => {
    const router = renderAt(ROUTES.researcherNewStudy, 'researcher')
    const user = userEvent.setup()
    await h1('Set up a study')
    const steps = screen.getByRole('navigation', { name: 'Study set-up steps' })
    expect(within(steps).getByText('Study details').closest('[aria-current]')).toHaveAttribute('aria-current', 'step')

    await user.type(screen.getByLabelText('Study title'), 'Screen Time Study')
    await user.type(screen.getByLabelText('Target number of participants'), '25')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await h1('Screen Time Study')).toBeInTheDocument()
    expect(screen.getByText('Draft')).toBeInTheDocument()
    const study = studiesTable.all().find((s) => s.title === 'Screen Time Study')
    expect(study).toMatchObject({ status: 'draft', target_participants: 25, approved_count: 0, start_date: null })
    expect(router.state.location.pathname).toBe(ROUTES.researcherStudyTasks(study?.id ?? ''))
    const step2 = within(screen.getByRole('navigation', { name: 'Study set-up steps' }))
    expect(step2.getByText('Questions and eligibility').closest('[aria-current]')).toHaveAttribute('aria-current', 'step')
    expect(step2.getByRole('link', { name: /Study details.*\(done\)/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Next: Rewards' })).toHaveAttribute('href', ROUTES.researcherStudyRewards(study?.id ?? ''))

    const [source] = recruitmentSourcesTable.all().filter((s) => s.study_id === study?.id)
    expect(source).toMatchObject({ label: 'Default link', is_default: true })
    expect(source.code).toMatch(/^[A-Z0-9]{8}$/)
  })

  it('walks the set-up steps with Next and Back, and step 1 reopens the details', async () => {
    const router = renderAt(ROUTES.researcherStudyTasks(DRAFT), 'researcher')
    const user = userEvent.setup()
    await h1('Hydration Diary (draft)')
    expect(screen.queryByRole('navigation', { name: 'Study sections' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Next: Rewards' }))
    expect(await screen.findByRole('heading', { name: 'Milestone rewards' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Next: Review and publish' }))
    expect(await screen.findByRole('heading', { name: 'Review and publish' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(ROUTES.researcherStudy(DRAFT))

    await user.click(within(screen.getByRole('navigation', { name: 'Study set-up steps' })).getByRole('link', { name: /Study details/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit study details' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('the review lists what is missing before publishing', async () => {
    renderAt(ROUTES.researcherStudy(DRAFT), 'researcher')
    const review = (await screen.findByRole('heading', { name: 'Review and publish' })).closest('section') as HTMLElement
    expect(within(review).getByText('Add a start date and an end date')).toBeInTheDocument()
    expect(within(review).getByRole('link', { name: 'Change rewards' })).toHaveAttribute('href', ROUTES.researcherStudyRewards(DRAFT))
    expect(within(review).getByRole('link', { name: 'Change quotas' })).toHaveAttribute('href', ROUTES.researcherStudyTasks(DRAFT))
  })
})

describe('Study overview /researcher/studies/:studyId (B2, B3, C6)', () => {
  it('shows recruitment numbers and sign-ups by source', async () => {
    renderAt(ROUTES.researcherStudy(MOOD), 'researcher')
    expect(await h1('Daily Mood & Sleep Study')).toBeInTheDocument()

    expect(await screen.findByText('Applied')).toBeInTheDocument()
    const tile = (label: string) => screen.getByText(label).parentElement as HTMLElement
    expect(within(tile('Applied')).getByText('23')).toBeInTheDocument()
    expect(within(tile('Waiting for review')).getByRole('link', { name: '4' })).toHaveAttribute(
      'href',
      ROUTES.researcherStudyParticipants(MOOD),
    )
    expect(within(tile('Approved / target')).getByText('18 / 50')).toBeInTheDocument()
    expect(within(tile('Places left')).getByText('32')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Recruitment progress' })).toBeInTheDocument()

    // One QR card per source (Library poster + Instagram)
    expect(screen.getByRole('img', { name: /QR code for Library poster: .*\/join\/LIBPOST1$/ })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /QR code for Instagram: .*\/join\/INSTAMS1$/ })).toBeInTheDocument()
  })

  it('shows total owed and each participant\'s progress from get_participation_summary (R-P5)', async () => {
    setMockSession('researcher')
    const stats = await getStudyStats(MOOD)
    renderAt(ROUTES.researcherStudy(MOOD), 'researcher')
    await h1('Daily Mood & Sleep Study')
    const owed = (await screen.findByText('Total owed')).parentElement as HTMLElement
    expect(within(owed).getByRole('link', { name: formatPence(stats.rewards_owed_pence) })).toHaveAttribute('href', ROUTES.researcherStudyRewards(MOOD))

    const section = screen.getByRole('heading', { name: 'Participant progress' }).closest('section') as HTMLElement
    const approved = enrolmentsTable.all().filter((e) => e.study_id === MOOD && (e.status === 'approved' || e.status === 'completed'))
    const rows = await within(section).findAllByRole('row')
    expect(rows).toHaveLength(approved.length + 1)
    const first = approved.sort((a, b) => b.applied_at.localeCompare(a.applied_at))[0]
    const summary = await getParticipationSummary(first.id)
    const row = within(section).getByText(applicantLabel(first.id)).closest('tr') as HTMLElement
    expect(await within(row).findByText(`${summary.completion_percent}%`, { exact: false })).toBeInTheDocument()
    expect(within(row).getAllByRole('cell')[3]).toHaveTextContent(formatPence(summary.earned_pence)) // Earned column
  })

  it('adds a recruitment source with its own code (R-R1)', async () => {
    renderAt(ROUTES.researcherStudy(MOOD), 'researcher')
    const user = userEvent.setup()
    await h1('Daily Mood & Sleep Study')

    await user.click(await screen.findByRole('button', { name: 'Add source' }))
    expect(await screen.findByText('Enter a name for the source, e.g. "Library poster"')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Add a recruitment source'), 'Student union')
    await user.click(screen.getByRole('button', { name: 'Add source' }))
    expect(await screen.findByRole('img', { name: /QR code for Student union/ })).toBeInTheDocument()
    const codes = recruitmentSourcesTable.all().map((s) => s.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('will not publish without dates (R-M3)', async () => {
    renderAt(ROUTES.researcherStudy(DRAFT), 'researcher')
    const user = userEvent.setup()
    await h1('Hydration Diary (draft)')

    await user.click(await screen.findByRole('button', { name: 'Publish study' }))
    const dialog = await screen.findByRole('dialog', { name: 'Publish your study?' })
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }))

    expect(await within(dialog).findByText('Add a start date and an end date before publishing.')).toBeInTheDocument()
    expect(studiesTable.all().find((s) => s.id === DRAFT)?.status).toBe('draft')
  })

  it('publishes a draft with dates (B2), and its QR link then opens a recruiting study page', async () => {
    studiesTable.save(studiesTable.all().map((s) => (s.id === DRAFT ? { ...s, start_date: '2027-01-01', end_date: '2027-03-01' } : s)))
    renderAt(ROUTES.researcherStudy(DRAFT), 'researcher')
    const user = userEvent.setup()
    await h1('Hydration Diary (draft)')

    await user.click(await screen.findByRole('button', { name: 'Publish study' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Publish' }))

    expect(await screen.findByRole('heading', { name: 'Your study is published' })).toBeInTheDocument()
    expect(screen.getByText('Recruiting')).toBeInTheDocument()
    expect(await screen.findByRole('img', { name: /QR code for .*\/join\// })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download QR' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publish study' })).not.toBeInTheDocument()
    expect(studiesTable.all().find((s) => s.id === DRAFT)?.status).toBe('recruiting')

    await user.click(screen.getByRole('button', { name: 'Go to study dashboard' }))
    expect(await screen.findByRole('heading', { name: 'Participant progress' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Study sections' })).toBeInTheDocument()
  })

  it('edits the study details (B1)', async () => {
    renderAt(ROUTES.researcherStudy(DRAFT), 'researcher')
    const user = userEvent.setup()
    await h1('Hydration Diary (draft)')

    await user.click(screen.getByRole('button', { name: 'Edit details' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit study details' })
    const title = within(dialog).getByLabelText('Study title')
    await user.clear(title)
    await user.type(title, 'Hydration Diary')
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

    expect(await h1('Hydration Diary')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each([['an unknown study', 'nope'], ['another researcher’s study', 'other']])('shows "Study not found" for %s', async (_, id) => {
    if (id === 'other') {
      studiesTable.save(studiesTable.all().map((s) => (s.id === MOOD ? { ...s, researcher_id: 'someone-else' } : s)))
    }
    renderAt(ROUTES.researcherStudy(id === 'other' ? MOOD : id), 'researcher')
    expect(await h1('Study not found')).toBeInTheDocument()
  })
})

describe('Participants /researcher/studies/:studyId/participants (C5, C7)', () => {
  const pendingIds = () => enrolmentsTable.all().filter((e) => e.study_id === MOOD && e.status === 'pending')

  it('lists pending applicants by enrolment id, never by name (R-X8), and shows their answers', async () => {
    renderAt(ROUTES.researcherStudyParticipants(MOOD), 'researcher')
    const user = userEvent.setup()

    expect(await screen.findByRole('tab', { name: 'Pending (4)' })).toHaveAttribute('aria-selected', 'true')
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('button', { name: /^Approve/ })).toHaveLength(4)
    expect(within(table).queryByText(/@example\.com/)).not.toBeInTheDocument()

    const [first] = within(table).getAllByRole('button', { name: /^View answers/ })
    await user.click(first)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(within(table).getByText('Age band')).toBeInTheDocument()
  })

  it('approving updates the enrolment, the count and notifies the participant', async () => {
    renderAt(ROUTES.researcherStudyParticipants(MOOD), 'researcher')
    const user = userEvent.setup()
    const target = pendingIds()[0]

    await screen.findByRole('tab', { name: 'Pending (4)' })
    const label = `#${target.id.replace(/-/g, '').slice(-6)}`
    await user.click(screen.getByRole('button', { name: `Approve ${label}` }))

    expect(await screen.findByRole('tab', { name: 'Pending (3)' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Approved (19)' })).toBeInTheDocument()
    expect(enrolmentsTable.all().find((e) => e.id === target.id)).toMatchObject({ status: 'approved', reviewed_by: '99999999-9999-9999-9999-999999999999' })
    expect(studiesTable.all().find((s) => s.id === MOOD)?.approved_count).toBe(19)
    expect(notificationsTable.all()).toContainEqual(expect.objectContaining({ user_id: target.participant_id, type: 'enrolment_approved' }))
  })

  it('rejecting needs a reason of at least 10 characters', async () => {
    renderAt(ROUTES.researcherStudyParticipants(MOOD), 'researcher')
    const user = userEvent.setup()
    const target = pendingIds()[0]
    const label = `#${target.id.replace(/-/g, '').slice(-6)}`

    await screen.findByRole('tab', { name: 'Pending (4)' })
    await user.click(screen.getByRole('button', { name: `Reject ${label}` }))
    const dialog = await screen.findByRole('dialog', { name: `Reject applicant ${label}?` })
    await user.type(within(dialog).getByLabelText('Reason'), 'Too short')
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }))
    expect(within(dialog).getByLabelText('Reason')).toHaveAccessibleDescription(
      'Give a reason of at least 10 characters. The applicant will see it.',
    )

    await user.type(within(dialog).getByLabelText('Reason'), ' for this study')
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(enrolmentsTable.all().find((e) => e.id === target.id)).toMatchObject({ status: 'rejected', rejection_reason: 'Too short for this study' })
    expect(notificationsTable.all()).toContainEqual(expect.objectContaining({ user_id: target.participant_id, type: 'enrolment_rejected' }))
  })

  it('approving the last place closes recruitment (C7, R-R2) and later approvals are refused', async () => {
    studiesTable.save(studiesTable.all().map((s) => (s.id === MOOD ? { ...s, target_participants: 19 } : s)))
    renderAt(ROUTES.researcherStudyParticipants(MOOD), 'researcher')
    const user = userEvent.setup()

    await screen.findByRole('tab', { name: 'Pending (4)' })
    const [first] = screen.getAllByRole('button', { name: /^Approve/ })
    await user.click(first)
    expect(await screen.findByRole('tab', { name: 'Pending (3)' })).toBeInTheDocument()
    expect(studiesTable.all().find((s) => s.id === MOOD)?.status).toBe('full')
    expect(studiesTable.all().find((s) => s.id === MOOD)?.recruitment_closed_at).not.toBeNull()
    expect(await screen.findByText('Full')).toBeInTheDocument()

    const [next] = screen.getAllByRole('button', { name: /^Approve/ })
    await user.click(next)
    expect(await screen.findByText(/This study isn't recruiting/)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Pending (3)' })).toBeInTheDocument()
  })
})
