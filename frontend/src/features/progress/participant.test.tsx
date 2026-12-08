import { screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@contract/routes'
import { addTaskResponse, listEnrolments, setMockEnrolmentStatus, taskResponsesTable } from '@/mocks/enrolments'
import { mockProfiles } from '@/mocks/profiles'
import { participationSummary } from '@/mocks/progress'
import { rewardClaimsTable } from '@/mocks/rewards'
import { MOOD_DAILY, MOOD_FINAL, STEPS_DAILY, tasksTable } from '@/mocks/tasks'
import { formatDate, formatPence } from '@/lib/format'
import { renderAt } from '@/test/renderRoute'

const MOOD = '11111111-1111-1111-1111-111111111111'
const PARTICIPANT = mockProfiles.participant.id
const TODAY = '2026-12-07'

const h1 = (name: string) => screen.findByRole('heading', { level: 1, name })
const myEnrolment = () => listEnrolments().find((e) => e.participant_id === PARTICIPANT && e.study_id === MOOD)

beforeEach(() => {
  // Only Date is faked: the seeded schedule and progress depend on "today".
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
})
afterEach(() => {
  vi.useRealTimers()
})

async function choose(user: UserEvent, comboboxName: string, optionName: string) {
  await user.click(screen.getByRole('combobox', { name: comboboxName }))
  await user.click(await screen.findByRole('option', { name: optionName }))
}

describe('dashboard /participant when not in a study (D1)', () => {
  it('offers join by code, and checks the code', async () => {
    const router = renderAt(ROUTES.participant, 'participant')
    const user = userEvent.setup()
    expect(await h1('My dashboard')).toBeInTheDocument()
    expect(await screen.findByText("You're not taking part in a study yet")).toBeInTheDocument()

    const code = screen.getByLabelText('Join a study by code')
    await user.type(code, 'abc')
    await user.click(screen.getByRole('button', { name: 'Find study' }))
    expect(code).toHaveAccessibleDescription('Enter the 8-character code from the study poster or link')

    await user.clear(code)
    await user.type(code, 'libpost1')
    await user.click(screen.getByRole('button', { name: 'Find study' }))
    expect(await h1('Daily Mood & Sleep Study')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(ROUTES.join('LIBPOST1'))
  })

  it('tells a rejected applicant kindly, with the reason', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'rejected')
    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findByText("Your application to Daily Mood & Sleep Study wasn't successful")).toBeInTheDocument()
    expect(screen.getByText('Mock rejection (dev switcher)')).toBeInTheDocument()
    expect(screen.getByLabelText('Join a study by code')).toBeInTheDocument()
  })
})

describe('dashboard /participant in a study (D1, D3, D4, D6, D9)', () => {
  it('shows completion, earnings and next milestone exactly as the summary returns them (R-P5)', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const summary = participationSummary(myEnrolment()?.id ?? '')
    if (!summary?.next_milestone) throw new Error('expected seeded progress with a next milestone')
    expect(summary.completion_percent).toBeGreaterThanOrEqual(30) // sanity: seeded history crosses the 20% threshold

    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findByText('Daily Mood & Sleep Study')).toBeInTheDocument()
    const ring = await screen.findByRole('progressbar', { name: `${summary.completion_percent}% Complete` })
    expect(ring).toHaveAttribute('aria-valuenow', String(summary.completion_percent))
    expect(screen.getByText(`${summary.completed_count} of ${summary.total_count} tasks done`)).toBeInTheDocument()
    expect(screen.getByText(formatPence(summary.earned_pence))).toBeInTheDocument()
    expect(screen.getByText(`${summary.next_milestone.completion_percent}%`)).toBeInTheDocument()
    expect(screen.queryByText(/Rewards start at/)).not.toBeInTheDocument()
    expect(screen.queryByText("You've missed some tasks")).not.toBeInTheDocument()
  })

  it('celebrates newly unlocked rewards once (D6)', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findByText(/You unlocked \d+ rewards!/)).toBeInTheDocument()
    expect(screen.getByText(/£20 voucher at 20%/)).toBeInTheDocument()
  })

  it('does not celebrate the same rewards on the next visit', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const enrolmentId = myEnrolment()?.id ?? ''
    const summary = participationSummary(enrolmentId)
    localStorage.setItem(`kv6014.seenMilestones.${enrolmentId}`, JSON.stringify(summary?.unlocked_milestones.map((m) => m.reward_id)))

    renderAt(ROUTES.participant, 'participant')
    await screen.findByRole('progressbar', { name: /Complete/ })
    expect(screen.queryByText(/^You unlocked (a reward|\d+ rewards)!$/)).not.toBeInTheDocument()
  })

  it('greets the participant and lists their latest check-ins, newest first, without onboarding answers', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findByText(`Welcome back, ${mockProfiles.participant.full_name}`)).toBeInTheDocument()
    const section = (await screen.findByRole('heading', { name: 'Recent check-ins' })).closest('section') as HTMLElement
    const mine = taskResponsesTable
      .all()
      .filter((r) => r.enrolment_id === myEnrolment()?.id && tasksTable.all().some((t) => t.id === r.task_id && t.task_type !== 'onboarding'))
      .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
      .slice(0, 5)
    const items = await within(section).findAllByRole('listitem')
    expect(items).toHaveLength(mine.length)
    expect(items[0]).toHaveTextContent(formatDate(mine[0].due_date))
    expect(within(section).queryByText(/onboarding/i)).not.toBeInTheDocument()
    // Has check-ins, so no first-day welcome
    expect(screen.queryByText(/^Welcome to the /)).not.toBeInTheDocument()
  })

  it('a participant approved today starts at 0% below the payment threshold', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved')
    // Their onboarding answers are a task_response too, but not a check-in
    const onboarding = tasksTable.all().find((t) => t.study_id === MOOD && t.task_type === 'onboarding')
    addTaskResponse({ task_id: onboarding?.id ?? '', enrolment_id: myEnrolment()?.id ?? '', due_date: TODAY, answers: {} })
    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findByRole('progressbar', { name: '0% Complete' })).toBeInTheDocument()
    expect(screen.getByText('£0')).toBeInTheDocument()
    expect(screen.getByText('Rewards start at 20% complete.')).toBeInTheDocument()
    expect(screen.queryByText(/^You unlocked (a reward|\d+ rewards)!$/)).not.toBeInTheDocument()
    // Figma "Eligibility results: approved": a welcome until the first check-in
    expect(screen.getByText('Welcome to the Daily Mood & Sleep Study')).toBeInTheDocument()
    expect(await screen.findByText('No check-ins yet. Your first one will show here.')).toBeInTheDocument()
  })

  it('lists today’s tasks with a Start link', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    renderAt(ROUTES.participant, 'participant')
    const start = await screen.findByRole('link', { name: 'Start Daily check-in' })
    expect(start).toHaveAttribute('href', ROUTES.participantTask(MOOD_DAILY))
    expect(screen.getByRole('link', { name: 'Start Weekly wellbeing survey' })).toBeInTheDocument()
    // Not open until 18 Jan
    expect(screen.queryByText('End-of-study questionnaire')).not.toBeInTheDocument()
  })

  it('warns when a task in the last 3 days was missed (D9, R-M9)', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const id = myEnrolment()?.id
    taskResponsesTable.save(taskResponsesTable.all().filter((r) => !(r.enrolment_id === id && r.due_date >= '2026-12-05')))

    renderAt(ROUTES.participant, 'participant')
    expect(await screen.findByText("You've missed some tasks")).toBeInTheDocument()
  })

  it('shows the approval notification and marks it read (D7)', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'pending')
    const { approveEnrolment } = await import('@/services/mock')
    const { setMockSession } = await import('@/mocks/session')
    setMockSession('researcher')
    await approveEnrolment(myEnrolment()?.id ?? '')

    renderAt(ROUTES.participant, 'participant')
    const user = userEvent.setup()
    expect(await screen.findByRole('link', { name: "You're in: Daily Mood & Sleep Study" })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: `Mark "You're in: Daily Mood & Sleep Study" as read` }))
    expect(await screen.findByRole('progressbar', { name: /Complete/ })).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.queryByRole('heading', { name: 'Notifications' })).not.toBeInTheDocument())
  })
})

describe('task page /participant/tasks/:taskId (D2)', () => {
  it('validates, saves one response for today, then shows it as done', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const router = renderAt(ROUTES.participantTask(MOOD_DAILY), 'participant')
    const user = userEvent.setup()
    expect(await h1('Daily check-in')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText('4 things to fix before submission')).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Steps today' })).toHaveAccessibleDescription('steps Enter a number')

    await choose(user, 'Which device are you wearing today?', 'Smart watch')
    await user.type(screen.getByRole('spinbutton', { name: 'Hours of sleep last night' }), '8')
    await user.type(screen.getByRole('spinbutton', { name: 'Steps today' }), '6500')
    await user.click(screen.getByRole('radio', { name: '4' }))
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('Check-in successful')).toBeInTheDocument()
    const saved = taskResponsesTable.all().filter((r) => r.enrolment_id === myEnrolment()?.id && r.task_id === MOOD_DAILY && r.due_date === TODAY)
    expect(saved).toHaveLength(1)
    expect(Object.values(saved[0].answers as Record<string, unknown>)).toEqual(expect.arrayContaining(['watch', 8, 6500, 4]))

    await user.click(screen.getByRole('link', { name: 'Back to my dashboard' }))
    expect(await h1('My dashboard')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(ROUTES.participant)
    const card = (await screen.findByRole('heading', { name: 'Daily check-in' })).closest('li') as HTMLElement
    expect(within(card).getByText('Done')).toBeInTheDocument()
  })

  it('shows "already submitted" for a task done today', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const { addTaskResponse } = await import('@/mocks/enrolments')
    addTaskResponse({ task_id: MOOD_DAILY, enrolment_id: myEnrolment()?.id ?? '', due_date: TODAY, answers: {} })

    renderAt(ROUTES.participantTask(MOOD_DAILY), 'participant')
    expect(await screen.findByText("You've already submitted this")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument()
  })

  it('a task that has not opened yet cannot be done', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    renderAt(ROUTES.participantTask(MOOD_FINAL), 'participant')
    expect(await screen.findByText("This task isn't open right now")).toBeInTheDocument()
  })

  it('a task from another study is not found', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    renderAt(ROUTES.participantTask(STEPS_DAILY), 'participant')
    expect(await h1("We couldn't find that task")).toBeInTheDocument()
  })
})

describe('rewards /participant/rewards (D4, D5)', () => {
  it('lists every milestone from the threshold up, with status from the summary', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const enrolmentId = myEnrolment()?.id ?? ''
    const summary = participationSummary(enrolmentId)
    if (!summary) throw new Error('no summary')
    // The research team has handed over the first reward (R-P4)
    rewardClaimsTable.save(
      rewardClaimsTable.all().map((c) => (c.enrolment_id === enrolmentId && c.reward_id === summary.unlocked_milestones[0].reward_id ? { ...c, status: 'issued' as const } : c)),
    )

    renderAt(ROUTES.participantRewards, 'participant')
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(9) // 20%, 30% … 100%
    expect(within(rows[0]).getByText('20%')).toBeInTheDocument()
    expect(within(rows[0]).getByText('Issued')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Unlocked')).toBeInTheDocument()
    expect(within(rows[8]).getByText('Keep the device')).toBeInTheDocument()
    expect(within(rows[8]).getByText('Locked')).toBeInTheDocument()

    const next = rows.find((r) => r.getAttribute('aria-current') === 'step') as HTMLElement
    expect(within(next).getByText(`${summary.next_milestone?.completion_percent}%`)).toBeInTheDocument()
    expect(screen.getByText('Earned so far').parentElement).toHaveTextContent(formatPence(summary.earned_pence))
  })

  it('claims never re-lock once unlocked (R-M8)', async () => {
    setMockEnrolmentStatus(PARTICIPANT, MOOD, 'approved', { withProgress: true })
    const enrolmentId = myEnrolment()?.id ?? ''
    const before = participationSummary(enrolmentId)?.unlocked_milestones.length ?? 0
    expect(before).toBeGreaterThan(0)
    // Responses disappear (e.g. data correction): completion drops, unlocked claims stay
    taskResponsesTable.save(taskResponsesTable.all().filter((r) => r.enrolment_id !== enrolmentId))
    const after = participationSummary(enrolmentId)
    expect(after?.completion_percent).toBe(0)
    expect(after?.unlocked_milestones).toHaveLength(before)
  })
})
